import { usePage } from '@inertiajs/react';
import { HomeIcon, SettingsIcon, UsersIcon } from 'lucide-react';

import { NavMain } from '@/components/nav-main';
import { NavProjects } from '@/components/nav-projects';
import { NavSecondary } from '@/components/nav-secondary';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
} from '@/components/ui/sidebar';

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { app, auth } = usePage().props;
    const { url } = usePage();
    const user = auth.user;

    const navMain = [
        {
            title: 'Painel',
            url: '/',
            icon: <HomeIcon />,
            isActive: url === '/',
        },
        ...(user?.is_admin ? [{
            title: 'Usuários',
            url: '/users',
            icon: <UsersIcon />,
            isActive: url.startsWith('/users'),
        }] : []),
    ];

    const navSecondary = [
        {
            title: 'Configurações do perfil',
            url: '/profile',
            icon: <SettingsIcon />,
            isActive: url === '/profile',
        },
    ];

    return (
        <Sidebar variant="inset" collapsible="icon" {...props}>
            <SidebarHeader>
                <div className="flex items-center gap-3 px-2 py-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
                    <div className="flex aspect-square size-9 items-center justify-center rounded-xl bg-gradient-to-br from-sidebar-primary to-chart-3 text-sidebar-primary-foreground shadow-sm">
                        <HomeIcon className="size-4" />
                    </div>
                    <div className="flex min-w-0 flex-col gap-0.5 leading-none group-data-[collapsible=icon]:hidden">
                        <span className="truncate font-semibold">{app.name}</span>
                        <span className="truncate text-xs text-muted-foreground">Área operacional</span>
                    </div>
                </div>
            </SidebarHeader>
            <SidebarContent>
                <NavMain items={navMain} />
                <NavProjects projects={[]} />
                <NavSecondary items={navSecondary} className="mt-auto" />
            </SidebarContent>
            <SidebarFooter>
                {user && <NavUser user={user} />}
            </SidebarFooter>
        </Sidebar>
    );
}
