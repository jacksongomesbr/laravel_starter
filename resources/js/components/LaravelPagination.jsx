import { router } from '@inertiajs/react';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';

function normalizeLabel(label) {
    return label
        .replace(/&laquo;|&lsaquo;/g, '')
        .replace(/&raquo;|&rsaquo;/g, '')
        .replace(/<[^>]*>/g, '')
        .trim();
}

function isPrevious(label) {
    return label.includes('&laquo;') || /previous|anterior/i.test(label);
}

function isNext(label) {
    return label.includes('&raquo;') || /next|próximo/i.test(label);
}

function visit(url) {
    router.visit(url, {
        preserveScroll: true,
        preserveState: true,
    });
}

export function LaravelPagination({ paginator }) {
    const page = paginator?.meta ?? paginator;
    const links = page?.links ?? [];

    if (!links.length || page.last_page <= 1) {
        return null;
    }

    return (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
                Mostrando {page.from ?? 0} a {page.to ?? 0} de {page.total ?? 0} resultados
            </p>
            <Pagination className="mx-0 w-auto justify-start sm:justify-end">
                <PaginationContent>
                    {links.map((link, index) => {
                        const label = normalizeLabel(link.label);
                        const key = `${link.label}-${index}`;

                        if (link.label === '...') {
                            return (
                                <PaginationItem key={key}>
                                    <PaginationEllipsis />
                                </PaginationItem>
                            );
                        }

                        if (!link.url) {
                            return (
                                <PaginationItem key={key}>
                                    <Button variant="ghost" size={isPrevious(link.label) || isNext(link.label) ? 'default' : 'icon'} disabled>
                                        {isPrevious(link.label) && <ChevronLeftIcon data-icon="inline-start" />}
                                        {isPrevious(link.label) && <span className="hidden sm:block">Anterior</span>}
                                        {!isPrevious(link.label) && !isNext(link.label) && label}
                                        {isNext(link.label) && <span className="hidden sm:block">Próxima</span>}
                                        {isNext(link.label) && <ChevronRightIcon data-icon="inline-end" />}
                                    </Button>
                                </PaginationItem>
                            );
                        }

                        if (isPrevious(link.label)) {
                            return (
                                <PaginationItem key={key}>
                                    <PaginationPrevious text="Anterior" href={link.url} onClick={(e) => { e.preventDefault(); visit(link.url); }} />
                                </PaginationItem>
                            );
                        }

                        if (isNext(link.label)) {
                            return (
                                <PaginationItem key={key}>
                                    <PaginationNext text="Próxima" href={link.url} onClick={(e) => { e.preventDefault(); visit(link.url); }} />
                                </PaginationItem>
                            );
                        }

                        return (
                            <PaginationItem key={key}>
                                <PaginationLink
                                    href={link.url}
                                    isActive={link.active}
                                    onClick={(e) => { e.preventDefault(); visit(link.url); }}
                                >
                                    {label}
                                </PaginationLink>
                            </PaginationItem>
                        );
                    })}
                </PaginationContent>
            </Pagination>
        </div>
    );
}
