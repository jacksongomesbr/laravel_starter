import { router } from '@inertiajs/react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { ChevronsUpDownIcon, LogOutIcon, SettingsIcon } from 'lucide-react';

import { ThemeToggle } from '@/components/ThemeToggle';

function getInitials(name?: string) {
    const normalizedName = name?.trim();

    if (!normalizedName) {
        return '?';
    }

    const parts = normalizedName.split(/\s+/).filter(Boolean);

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return parts
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}

export function NavUser({
    user,
}: {
    user: {
        name: string;
        user_profile?: {
            display_name?: string | null;
            email?: string | null;
            avatar_url?: string | null;
        } | null;
    };
}) {
    const { isMobile } = useSidebar();

    const displayName = user.user_profile?.display_name ?? user.name;
    const email = user.user_profile?.email;
    const initials = getInitials(displayName ?? user.name);

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />}>
                        <Avatar size="sm">
                            <AvatarFallback>{initials}</AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                            <span className="truncate font-medium">{displayName}</span>
                            <span className="truncate text-xs">{email}</span>
                        </div>
                        <ChevronsUpDownIcon className="ml-auto" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="min-w-56 rounded-lg"
                        side={isMobile ? 'bottom' : 'right'}
                        align="end"
                        sideOffset={4}
                    >
                        <DropdownMenuLabel className="p-0 font-normal">
                            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                                <Avatar size="sm">
                                    <AvatarFallback>{initials}</AvatarFallback>
                                </Avatar>
                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-medium">{displayName}</span>
                                    <span className="truncate text-xs">{email}</span>
                                </div>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                            <DropdownMenuItem onClick={() => router.visit('/profile')}>
                                <SettingsIcon />
                                Perfil
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                        <ThemeToggle />
                        <DropdownMenuGroup>
                            <DropdownMenuItem onClick={() => router.post('/logout')}>
                                <LogOutIcon />
                                Sair
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
