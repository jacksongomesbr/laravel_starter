import { Link, usePage } from '@inertiajs/react';

import { AppSidebar } from '@/components/app-sidebar';
import NotificationBell from '@/components/NotificationBell';
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';

const routeLabels = {
    users: 'Usuários',
    create: 'Criar',
    edit: 'Editar',
    imports: 'Importações',
    profile: 'Perfil',
    notifications: 'Notificações',
};

function Header() {
    const { url } = usePage();
    const pathname = url.split(/[?#]/)[0] || '/';
    const segments = pathname
        .split('/')
        .filter(Boolean)
        .map((s, i, arr) => ({
            label: routeLabels[s] ?? s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' '),
            href: '/' + arr.slice(0, i + 1).join('/'),
        }))
        .filter((segment, i, arr) => {
            const isIntermediateId = i < arr.length - 1 && /^\d+$/.test(segment.label);

            return !isIntermediateId;
        });

    return (
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 overflow-hidden border-b border-primary/10 bg-background shadow-sm md:rounded-t-xl">
            <div className="flex min-w-0 items-center gap-3 px-4">
                <SidebarTrigger className="-ml-1 size-11" />
                <Breadcrumb className="min-w-0">
                    <BreadcrumbList className="flex-nowrap overflow-hidden">
                        <BreadcrumbItem className="shrink-0">
                            {segments.length === 0 ? (
                                <BreadcrumbPage>Painel</BreadcrumbPage>
                            ) : (
                                <BreadcrumbLink render={<Link href="/" />}>Painel</BreadcrumbLink>
                            )}
                        </BreadcrumbItem>
                        {segments.map((segment, i) => [
                            <BreadcrumbSeparator key={`sep-${segment.href}`} className="shrink-0" />,
                            <BreadcrumbItem key={segment.href} className="min-w-0">
                                {i < segments.length - 1 ? (
                                    <BreadcrumbLink render={<Link href={segment.href} />} className="truncate">
                                        {segment.label}
                                    </BreadcrumbLink>
                                ) : (
                                    <BreadcrumbPage className="truncate">{segment.label}</BreadcrumbPage>
                                )}
                            </BreadcrumbItem>,
                        ])}
                    </BreadcrumbList>
                </Breadcrumb>
            </div>
            <div className="ml-auto flex items-center gap-2 px-4">
                <NotificationBell />
            </div>
        </header>
    );
}

export default function AuthenticatedLayout({ children }) {
    return (
        <TooltipProvider>
            <SidebarProvider>
                <AppSidebar />
                <SidebarInset className="min-h-screen bg-[radial-gradient(circle_at_top_left,var(--page-wash-primary)_0,transparent_22rem),radial-gradient(circle_at_top_right,var(--page-wash-accent)_0,transparent_24rem)] [background-size:100%_100%] md:peer-data-[variant=inset]:h-[calc(100svh-1rem)] md:peer-data-[variant=inset]:min-h-0 md:peer-data-[variant=inset]:overflow-hidden">
                    <Header />
                    <main aria-label="Conteúdo principal" className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-5 sm:px-4 lg:px-6">
                        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
                            {children}
                        </div>
                    </main>
                </SidebarInset>
            </SidebarProvider>
        </TooltipProvider>
    );
}
