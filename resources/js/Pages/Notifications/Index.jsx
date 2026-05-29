import { Link, router } from '@inertiajs/react';
import {
    AlertCircleIcon,
    BellIcon,
    BellOffIcon,
    CheckCheckIcon,
    ExternalLinkIcon,
    FileCheckIcon,
    InboxIcon,
    UserPlusIcon,
} from 'lucide-react';

import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { LaravelPagination } from '@/components/LaravelPagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { formatLocalDateTime } from '@/lib/datetime';
import { cn } from '@/lib/utils';

const statusFilters = [
    { label: 'Todas', value: 'all' },
    { label: 'Não lidas', value: 'unread' },
    { label: 'Lidas', value: 'read' },
];

function plainText(value) {
    return (value ?? '')
        .replace(/<[^>]*>/g, '')
        .replace('Users export ready', 'Exportação de usuários pronta')
        .replace('Your users CSV export completed with', 'Sua exportação CSV de usuários foi concluída com')
        .replace('and was sent by email.', 'e está disponível para download.')
        .replace('e enviada por email.', 'e está disponível para download.')
        .replace(/\b1 row\b/g, '1 linha')
        .replace(/\b(\d+) rows\b/g, '$1 linhas')
        .replace('Users export failed', 'Exportação de usuários falhou')
        .replace('Your users CSV export could not be completed.', 'Sua exportação CSV de usuários não pôde ser concluída.')
        .replace('New user registered', 'Novo usuário cadastrado')
        .replace(/^User "/, 'Usuário "')
        .replace('has been created.', 'foi criado.');
}

function notificationMeta(notification) {
    if (notification.type === 'NewUserRegistered') {
        return {
            icon: UserPlusIcon,
            label: 'Usuário',
            iconClass: 'bg-primary/10 text-primary',
        };
    }

    if (notification.type === 'UserExportFailed') {
        return {
            icon: AlertCircleIcon,
            label: 'Falha',
            iconClass: 'bg-destructive/10 text-destructive',
        };
    }

    if (notification.type === 'UserExportCompleted') {
        return {
            icon: FileCheckIcon,
            label: 'Exportação',
            iconClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200',
        };
    }

    return {
        icon: BellIcon,
        label: 'Sistema',
        iconClass: 'bg-muted text-muted-foreground',
    };
}

function filterHref(nextFilters) {
    const params = new URLSearchParams();

    Object.entries(nextFilters).forEach(([key, value]) => {
        if (value && value !== 'all') {
            params.set(key, value);
        }
    });

    const query = params.toString();

    return query ? `/notifications?${query}` : '/notifications';
}

function isDownloadLink(link) {
    return link?.includes('/download');
}

function SummaryMetric({ label, value, tone = 'neutral' }) {
    return (
        <div
            className={cn(
                'rounded-lg border bg-card/80 px-4 py-3 shadow-sm',
                tone === 'primary' && 'border-primary/20 bg-primary/5',
                tone === 'success' && 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-500/30 dark:bg-emerald-500/10',
                tone === 'danger' && 'border-destructive/20 bg-destructive/5'
            )}
        >
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
        </div>
    );
}

function FilterButton({ active, href, children }) {
    return (
        <Link
            href={href}
            preserveScroll
            className={cn(
                'inline-flex min-h-9 items-center rounded-md border px-3 py-1.5 text-sm font-medium transition',
                active
                    ? 'border-primary/20 bg-primary/10 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
        >
            {children}
        </Link>
    );
}

function NotificationItem({ notification, onMarkAsRead }) {
    const isUnread = !notification.read_at;
    const meta = notificationMeta(notification);
    const Icon = meta.icon;
    const title = plainText(notification.data?.title);
    const body = plainText(notification.data?.body);

    function handleNotificationLink(event) {
        if (!isUnread) {
            return;
        }

        event.preventDefault();
        onMarkAsRead(notification, notification.data.link);
    }

    return (
        <article
            className={cn(
                'rounded-lg border bg-card p-4 shadow-sm transition hover:border-primary/20',
                isUnread ? 'border-primary/20 bg-primary/5' : 'border-border'
            )}
        >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', meta.iconClass)}>
                    <Icon className="size-5" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                {notification.data?.link ? (
                                    isDownloadLink(notification.data.link) ? (
                                        <a
                                            href={notification.data.link}
                                            onClick={handleNotificationLink}
                                            className="font-semibold hover:underline"
                                        >
                                            {title}
                                        </a>
                                    ) : (
                                        <Link
                                            href={notification.data.link}
                                            onClick={handleNotificationLink}
                                            className="font-semibold hover:underline"
                                        >
                                            {title}
                                        </Link>
                                    )
                                ) : (
                                    <h2 className="font-semibold">{title}</h2>
                                )}
                                <Badge variant="secondary">{meta.label}</Badge>
                                {isUnread ? <Badge>Nova</Badge> : <Badge variant="outline">Lida</Badge>}
                            </div>
                            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{body}</p>
                        </div>

                        <time className="shrink-0 text-sm text-muted-foreground" dateTime={notification.created_at}>
                            {formatLocalDateTime(notification.created_at)}
                        </time>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        {notification.data?.link && (
                            isDownloadLink(notification.data.link) ? (
                                <a
                                    href={notification.data.link}
                                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[0.8rem] font-medium hover:bg-muted hover:text-foreground"
                                >
                                    <ExternalLinkIcon data-icon="inline-start" />
                                    Baixar CSV
                                </a>
                            ) : (
                                <Button variant="outline" size="sm" nativeButton={false} render={<Link href={notification.data.link} />}>
                                    <ExternalLinkIcon data-icon="inline-start" />
                                    Abrir destino
                                </Button>
                            )
                        )}
                        {isUnread && (
                            <Button variant="ghost" size="sm" onClick={() => onMarkAsRead(notification)}>
                                <CheckCheckIcon data-icon="inline-start" />
                                Marcar como lida
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
}

export default function Index({ notifications, summary, filters, typeFilters = [{ label: 'Todos os tipos', value: 'all' }] }) {
    const activeFilters = {
        status: filters?.status ?? 'all',
        type: filters?.type ?? 'all',
    };
    const summaryMetrics = summary.metrics ?? [
        { label: 'Total', value: summary.total, tone: 'primary' },
        { label: 'Não lidas', value: summary.unread, tone: summary.unread > 0 ? 'danger' : 'neutral' },
    ];
    const showTypeFilters = typeFilters.length > 1;
    const hasUnread = summary.unread > 0;
    const hasAnyNotifications = summary.total > 0;
    const hasFilteredNotifications = notifications.data.length > 0;

    function handleMarkAsRead(notification, visitAfterRead = null) {
        router.patch(`/notifications/${notification.id}/read`, {}, {
            preserveScroll: true,
            preserveState: false,
            onSuccess: () => {
                if (visitAfterRead) {
                    if (isDownloadLink(visitAfterRead)) {
                        window.location.assign(visitAfterRead);

                        return;
                    }

                    router.visit(visitAfterRead);
                }
            },
        });
    }

    function handleMarkAllAsRead() {
        if (!hasUnread) {
            return;
        }

        router.patch('/notifications/read-all', {}, {
            preserveScroll: true,
            preserveState: false,
        });
    }

    return (
        <div className="flex flex-col gap-6">
            <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="max-w-2xl">
                    <p className="mb-3 w-fit rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                        Central de eventos
                    </p>
                    <h1 className="text-3xl font-semibold tracking-tight">Notificações</h1>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        Acompanhe eventos persistentes da plataforma, como exportações em segundo plano e alterações relevantes de usuários.
                    </p>
                </div>
                <Button
                    variant="outline"
                    onClick={handleMarkAllAsRead}
                    disabled={!hasUnread}
                    className="min-h-11 gap-2 self-start"
                >
                    <CheckCheckIcon className="size-4" aria-hidden="true" />
                    Marcar todas como lidas
                </Button>
            </header>

            <section aria-label="Resumo de notificações" className={cn(
                'grid grid-cols-2 gap-3',
                summaryMetrics.length >= 4 && 'min-[576px]:grid-cols-4'
            )}>
                {summaryMetrics.map((metric) => (
                    <SummaryMetric
                        key={metric.label}
                        label={metric.label}
                        value={metric.value}
                        tone={metric.tone}
                    />
                ))}
            </section>

            <section aria-label="Filtros de notificações" className="flex flex-col gap-3 rounded-lg border bg-card/80 p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-muted-foreground">Status</span>
                    {statusFilters.map((filter) => (
                        <FilterButton
                            key={filter.value}
                            active={activeFilters.status === filter.value}
                            href={filterHref({ ...activeFilters, status: filter.value })}
                        >
                            {filter.label}
                        </FilterButton>
                    ))}
                </div>
                {showTypeFilters && (
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-muted-foreground">Tipo</span>
                        {typeFilters.map((filter) => (
                            <FilterButton
                                key={filter.value}
                                active={activeFilters.type === filter.value}
                                href={filterHref({ ...activeFilters, type: filter.value })}
                            >
                                {filter.label}
                            </FilterButton>
                        ))}
                    </div>
                )}
                <p className="text-sm text-muted-foreground">
                    Mostrando {summary.filtered} de {summary.total} notificações.
                </p>
            </section>

            {!hasAnyNotifications ? (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <BellOffIcon />
                        </EmptyMedia>
                        <EmptyTitle>Nenhuma notificação</EmptyTitle>
                        <EmptyDescription>
                            Tudo em dia. Novas notificações aparecerão aqui.
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : !hasFilteredNotifications ? (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <InboxIcon />
                        </EmptyMedia>
                        <EmptyTitle>Nenhum resultado para estes filtros</EmptyTitle>
                        <EmptyDescription>
                            Ajuste o status ou tipo para ver outras notificações.
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <section aria-label="Lista de notificações" className="flex flex-col gap-3">
                    {notifications.data.map((notification) => (
                        <NotificationItem
                            key={notification.id}
                            notification={notification}
                            onMarkAsRead={handleMarkAsRead}
                        />
                    ))}
                </section>
            )}

            <LaravelPagination paginator={notifications} />
        </div>
    );
}

Index.layout = (page) => <AuthenticatedLayout>{page}</AuthenticatedLayout>;
