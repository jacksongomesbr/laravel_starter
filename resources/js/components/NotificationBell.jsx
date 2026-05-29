import { useEffect, useState, useCallback } from 'react';
import { router, usePage } from '@inertiajs/react';
import { BellIcon, UserPlusIcon, MailIcon, StarIcon, AlertCircleIcon, FileCheckIcon } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { formatLocalRelativeTime } from '@/lib/datetime';
import { cn } from '@/lib/utils';
import echo from '@/echo';

const iconMap = {
    'user-plus': UserPlusIcon,
    mail: MailIcon,
    star: StarIcon,
    'alert-circle': AlertCircleIcon,
    'file-check': FileCheckIcon,
};

function getIcon(iconName) {
    if (!iconName) return null;
    const Icon = iconMap[iconName] ?? BellIcon;
    return <Icon className="text-muted-foreground" />;
}

function notificationPreview(body) {
    if (!body) return null;

    if (typeof DOMParser !== 'undefined') {
        return new DOMParser()
            .parseFromString(body, 'text/html')
            .body
            .textContent
            ?.replace(/\s+/g, ' ')
            .trim();
    }

    return body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function translateLegacyNotificationText(value) {
    return (value ?? '')
        .replace('Users export ready', 'Exportação de usuários pronta')
        .replace('Users export failed', 'Exportação de usuários falhou')
        .replace('Your users CSV export completed with', 'Sua exportação CSV de usuários foi concluída com')
        .replace('and was sent by email.', 'e está disponível para download.')
        .replace('e enviada por email.', 'e está disponível para download.')
        .replace(/\b1 row\b/g, '1 linha')
        .replace(/\b(\d+) rows\b/g, '$1 linhas')
        .replace('Your users CSV export could not be completed.', 'Sua exportação CSV de usuários não pôde ser concluída.')
        .replace('New user registered', 'Novo usuário cadastrado')
        .replace(/^User "/, 'Usuário "')
        .replace('has been created.', 'foi criado.');
}

function isUserExportNotification(notification) {
    const payload = notification?.data ?? notification;
    const type = payload?.type ?? notification?.type;
    const title = payload?.title ?? notification?.title;

    return type?.endsWith('UserExportCompleted')
        || type?.endsWith('UserExportFailed')
        || type?.endsWith('UserImportCompleted')
        || type?.endsWith('UserImportFailed')
        || title?.startsWith('Users export ')
        || title?.startsWith('Exportação de usuários ')
        || title?.startsWith('Importação de usuários ');
}

function isUserImportNotification(notification) {
    const payload = notification?.data ?? notification;
    const type = payload?.type ?? notification?.type;
    const title = payload?.title ?? notification?.title;

    return type?.endsWith('UserImportCompleted')
        || type?.endsWith('UserImportFailed')
        || title?.startsWith('Importação de usuários ');
}

function isDownloadLink(link) {
    return link?.includes('/download');
}

function emitNotificationReceived(notification) {
    const event = {
        notification,
        receivedAt: Date.now(),
    };

    window.__recentNotificationEvents = [
        event,
        ...(window.__recentNotificationEvents ?? []),
    ].slice(0, 20);
    window.dispatchEvent(new CustomEvent('notifications:received', { detail: event }));
}

function emitUserImportStatusChanged(payload) {
    const event = {
        payload,
        receivedAt: Date.now(),
    };

    window.__recentUserImportStatusEvents = [
        event,
        ...(window.__recentUserImportStatusEvents ?? []),
    ].slice(0, 20);
    window.dispatchEvent(new CustomEvent('user-import:status-changed', { detail: event }));
}

export default function NotificationBell() {
    const { props: { auth } } = usePage();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [open, setOpen] = useState(false);

    const fetchNotifications = useCallback(() => {
        return fetch('/notifications/dropdown', {
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
        })
            .then((r) => r.json())
            .then((data) => {
                setNotifications(data.notifications);
                setUnreadCount(data.unread_count);
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    useEffect(() => {
        if (!auth?.user || !echo) return;

        const channel = echo.private(`App.Models.User.${auth.user.id}`);
        const refreshNotifications = ({ shouldOpen = false } = {}) => {
            fetchNotifications().then(() => {
                if (shouldOpen) {
                    setOpen(true);
                }
            });
        };

        channel.notification((notification) => {
            const payload = notification?.data ?? notification;

            emitNotificationReceived(notification);
            if (payload?.import) {
                emitUserImportStatusChanged({ import: payload.import });
            }
            if (isUserImportNotification(notification) && window.location.pathname === '/users/imports/create') {
                router.visit(`${window.location.pathname}${window.location.search}`, {
                    preserveScroll: true,
                    preserveState: false,
                    replace: true,
                });
            }
            refreshNotifications({
                shouldOpen: isUserExportNotification(notification),
            });
        });

        channel.listen('.NewUserRegistered', () => refreshNotifications());
        channel.listen('.UserExportCompleted', () => refreshNotifications({ shouldOpen: true }));
        channel.listen('.UserExportFailed', () => refreshNotifications({ shouldOpen: true }));
        channel.listen('.UserImportCompleted', () => refreshNotifications({ shouldOpen: true }));
        channel.listen('.UserImportFailed', () => refreshNotifications({ shouldOpen: true }));
        channel.listen('.UserImportStatusChanged', emitUserImportStatusChanged);

        return () => {
            channel.stopListeningForNotification();
            channel.stopListening('.NewUserRegistered');
            channel.stopListening('.UserExportCompleted');
            channel.stopListening('.UserExportFailed');
            channel.stopListening('.UserImportCompleted');
            channel.stopListening('.UserImportFailed');
            channel.stopListening('.UserImportStatusChanged');
        };
    }, [auth?.user, fetchNotifications]);

    const handleItemClick = (notification) => {
        setOpen(false);

        if (!notification.read_at) {
            fetch(`/notifications/${notification.id}/read`, {
                method: 'PATCH',
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
            }).then(() => {
                setNotifications((prev) =>
                    prev.map((n) => (n.id === notification.id ? { ...n, read_at: new Date().toISOString() } : n))
                );
                setUnreadCount((prev) => Math.max(0, prev - 1));

                if (isDownloadLink(notification.data?.link)) {
                    window.location.assign(notification.data.link);
                } else if (notification.data?.link) {
                    router.visit(notification.data.link);
                }
            });
        } else if (isDownloadLink(notification.data?.link)) {
            window.location.assign(notification.data.link);
        } else if (notification.data?.link) {
            router.visit(notification.data.link);
        }
    };

    return (
        <DropdownMenu open={open} onOpenChange={(v) => { setOpen(v); if (v) fetchNotifications(); }}>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="relative size-11" />}>
                <BellIcon />
                {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full border border-background bg-primary text-[10px] font-semibold text-primary-foreground shadow-sm">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Notificações</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                    <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                        Nenhuma notificação
                    </div>
                ) : (
                    <DropdownMenuGroup>
                        {notifications.map((n) => {
                            const preview = translateLegacyNotificationText(notificationPreview(n.data?.body));

                            return (
                                <DropdownMenuItem
                                    key={n.id}
                                    onClick={() => handleItemClick(n)}
                                    className={cn(!n.read_at && 'font-semibold')}
                                >
                                    <div className="flex items-start gap-3 py-1">
                                        <div className="mt-0.5 flex size-5 shrink-0 items-center justify-center">
                                            {getIcon(n.data?.icon) ?? (
                                                <BellIcon className="text-muted-foreground" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm leading-none">{translateLegacyNotificationText(n.data?.title)}</p>
                                            {preview && (
                                                <p className="mt-1 max-h-8 overflow-hidden text-xs leading-4 text-muted-foreground">
                                                    {preview}
                                                </p>
                                            )}
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                {formatLocalRelativeTime(n.created_at)}
                                            </p>
                                        </div>
                                        {!n.read_at && (
                                            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                                        )}
                                    </div>
                                </DropdownMenuItem>
                            );
                        })}
                    </DropdownMenuGroup>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                    <DropdownMenuItem
                        onClick={() => { setOpen(false); router.visit('/notifications'); }}
                        className="justify-center text-xs text-muted-foreground"
                    >
                        Ver todas as notificações
                    </DropdownMenuItem>
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
