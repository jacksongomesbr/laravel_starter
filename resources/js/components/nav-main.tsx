import { Link } from '@inertiajs/react';

import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from '@/components/ui/sidebar';
import { ChevronRightIcon } from 'lucide-react';

export function NavMain({
    items,
}: {
    items: {
        title: string;
        url: string;
        icon: React.ReactNode;
        isActive?: boolean;
        items?: {
            title: string;
            url: string;
        }[];
    }[];
}) {
    return (
        <SidebarGroup>
            <SidebarGroupLabel>Plataforma</SidebarGroupLabel>
            <SidebarMenu>
                {items.map((item) => (
                    <Collapsible key={item.title} defaultOpen={item.isActive} render={<SidebarMenuItem />}>
                        <SidebarMenuButton
                            tooltip={item.title}
                            className="min-h-11"
                            render={<Link href={item.url} />}
                            isActive={item.isActive}
                        >
                            {item.icon}
                            <span>{item.title}</span>
                        </SidebarMenuButton>
                        {item.items?.length ? (
                            <>
                                <CollapsibleTrigger render={<SidebarMenuAction className="size-11 aria-expanded:rotate-90" />}>
                                    <ChevronRightIcon />
                                    <span className="sr-only">Alternar</span>
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                    <SidebarMenuSub>
                                        {item.items?.map((subItem) => (
                                            <SidebarMenuSubItem key={subItem.title}>
                                                <SidebarMenuSubButton className="min-h-11" render={<Link href={subItem.url} />}>
                                                    <span>{subItem.title}</span>
                                                </SidebarMenuSubButton>
                                            </SidebarMenuSubItem>
                                        ))}
                                    </SidebarMenuSub>
                                </CollapsibleContent>
                            </>
                        ) : null}
                    </Collapsible>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}
