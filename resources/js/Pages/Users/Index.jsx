import { Link, router } from '@inertiajs/react';
import {
    CheckCircle2Icon,
    ClockIcon,
    FileDownIcon,
    FileUpIcon,
    HistoryIcon,
    MailCheckIcon,
    PencilIcon,
    PlusIcon,
    SearchIcon,
    ShieldCheckIcon,
    TrashIcon,
    UserRoundIcon,
    UserRoundXIcon,
    UsersIcon,
    XCircleIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { LaravelPagination } from '@/components/LaravelPagination';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatLocalDate, formatLocalDateTime } from '@/lib/datetime';
import { cn } from '@/lib/utils';

const activeExportStatuses = ['pending', 'processing', 'finalizing'];
const finishedExportStatuses = ['completed', 'failed'];
const activeImportStatuses = ['uploaded', 'processing'];
const recentEventWindowMs = 60_000;

function exportStatusLabel(status) {
    return {
        pending: 'Na fila',
        processing: 'Processando',
        finalizing: 'Preparando arquivo',
        completed: 'Concluída',
        failed: 'Falhou',
    }[status] ?? status;
}

function importStatusLabel(status) {
    return {
        uploaded: 'Enviada',
        previewed: 'Aguardando confirmação',
        processing: 'Processando',
        completed: 'Concluída',
        failed: 'Falhou',
    }[status] ?? status;
}

function exportBadgeVariant(status) {
    if (status === 'completed') return 'secondary';
    if (status === 'failed') return 'destructive';
    return 'outline';
}

function importBadgeVariant(status) {
    if (status === 'completed') return 'secondary';
    if (status === 'failed') return 'destructive';
    if (status === 'previewed') return 'outline';
    return 'outline';
}

function formatExportTime(value) {
    return formatLocalDateTime(value);
}

function formatRowCount(count) {
    const value = Number(count ?? 0);

    return `${value.toLocaleString('pt-BR')} ${value === 1 ? 'linha' : 'linhas'}`;
}

function formatRowDelivery(count) {
    const value = Number(count ?? 0);

    return `${formatRowCount(value)} ${value === 1 ? 'está disponível' : 'estão disponíveis'} para download.`;
}

function formatFileSize(bytes) {
    const value = Number(bytes ?? 0);

    if (!value) return null;

    return new Intl.NumberFormat('pt-BR', {
        maximumFractionDigits: value >= 1024 * 1024 ? 1 : 0,
        style: 'unit',
        unit: value >= 1024 * 1024 ? 'megabyte' : 'kilobyte',
    }).format(value >= 1024 * 1024 ? value / 1024 / 1024 : value / 1024);
}

function formatImportSummary(importRequest) {
    if (!importRequest) return '';

    if (importRequest.status === 'completed') {
        return `${importRequest.created_rows} criados, ${importRequest.updated_rows} atualizados.`;
    }

    if (importRequest.status === 'previewed') {
        return `${importRequest.valid_rows} válidos, ${importRequest.failed_rows} com erro.`;
    }

    return `${importRequest.total_rows} linhas analisadas.`;
}

function isExportNotification(notification) {
    return notification?.type?.endsWith('UserExportCompleted')
        || notification?.type?.endsWith('UserExportFailed')
        || notification?.title?.startsWith('Exportação de usuários ');
}

function isImportNotification(notification) {
    return notification?.type?.endsWith('UserImportCompleted')
        || notification?.type?.endsWith('UserImportFailed')
        || notification?.title?.startsWith('Importação de usuários ');
}

function mergeImport(imports, importRequest) {
    if (!importRequest) return imports;

    const nextImports = [
        importRequest,
        ...imports.filter((item) => item.id !== importRequest.id),
    ];

    return nextImports.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function MetricTile({ label, value, helper, icon: Icon, tone = 'muted' }) {
    return (
        <div
            className={cn(
                'flex min-w-0 items-center gap-3 rounded-xl border bg-background/80 px-3 py-2.5 shadow-sm',
                tone === 'info' && 'border-chart-3/20 bg-chart-3/5',
                tone === 'warning' && 'border-chart-2/25 bg-chart-2/10',
                tone === 'success' && 'border-chart-4/20 bg-chart-4/5',
                tone === 'danger' && 'border-destructive/20 bg-destructive/5',
            )}
        >
            <div
                className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-lg',
                    tone === 'info'
                        ? 'bg-chart-3/10 text-chart-3'
                        : tone === 'warning'
                            ? 'bg-chart-2/15 text-chart-2'
                            : tone === 'success'
                                ? 'bg-chart-4/10 text-chart-4'
                        : tone === 'danger'
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-primary/10 text-primary',
                )}
            >
                <Icon className="size-4" />
            </div>
            <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="truncate text-lg font-semibold">{value}</p>
                {helper && <p className="truncate text-xs text-muted-foreground">{helper}</p>}
            </div>
        </div>
    );
}

function ExportRequestSummary({ exportRequest, framed = true }) {
    return (
        <div className={cn('grid gap-2', framed && 'rounded-md border bg-muted/30 p-3')}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                    <MailCheckIcon className="size-4 text-muted-foreground" />
                    <span className="text-sm font-medium">
                        Solicitação #{exportRequest.id}
                    </span>
                    <Badge variant={exportBadgeVariant(exportRequest.status)}>
                        {exportStatusLabel(exportRequest.status)}
                    </Badge>
                </div>
                <span className="text-xs text-muted-foreground">
                    {formatExportTime(exportRequest.created_at)}
                </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${exportRequest.progress}%` }}
                />
            </div>
            <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span>{exportRequest.progress}% concluído</span>
                {exportRequest.status === 'completed' && (
                    <span>{formatRowCount(exportRequest.row_count)} para download</span>
                )}
                {exportRequest.status === 'failed' && (
                    <span className="text-destructive">
                        A exportação falhou.
                    </span>
                )}
            </div>
            {exportRequest.download_url && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <a
                        href={exportRequest.download_url}
                        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'min-h-11')}
                    >
                        <FileDownIcon data-icon="inline-start" />
                        Baixar CSV
                    </a>
                    <span className="text-xs text-muted-foreground">
                        {[formatFileSize(exportRequest.file_size), exportRequest.expires_at ? `expira em ${formatExportTime(exportRequest.expires_at)}` : null]
                            .filter(Boolean)
                            .join(' · ')}
                    </span>
                </div>
            )}
        </div>
    );
}

function FinishedExportSummary({ exportRequest, onOpenHistory }) {
    const completed = exportRequest.status === 'completed';
    const Icon = completed ? CheckCircle2Icon : XCircleIcon;

    return (
        <div
            className={cn(
                'flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between',
                completed ? 'border-primary/20 bg-primary/5' : 'border-destructive/20 bg-destructive/5',
            )}
        >
            <div className="flex min-w-0 items-start gap-3">
                <div
                    className={cn(
                        'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg',
                        completed ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive',
                    )}
                >
                    <Icon className="size-4" />
                </div>
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium">
                            {completed ? 'Última exportação concluída' : 'Última exportação falhou'}
                        </p>
                        <Badge variant={exportBadgeVariant(exportRequest.status)}>
                            Solicitação #{exportRequest.id}
                        </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {completed
                            ? formatRowDelivery(exportRequest.row_count)
                            : 'O CSV não pôde ser concluído.'}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {formatExportTime(exportRequest.completed_at || exportRequest.created_at)}
                    </p>
                    {completed && exportRequest.expires_at && (
                        <p className="mt-1 text-xs text-muted-foreground">
                            Download disponível até {formatExportTime(exportRequest.expires_at)}
                        </p>
                    )}
                </div>
            </div>
            <div className="flex flex-wrap gap-2">
                {exportRequest.download_url && (
                    <a
                        href={exportRequest.download_url}
                        className={cn(buttonVariants({ variant: 'default', size: 'sm' }), 'min-h-11')}
                    >
                        <FileDownIcon data-icon="inline-start" />
                        Baixar CSV
                    </a>
                )}
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="min-h-11"
                    aria-label={`Ver histórico da solicitação ${exportRequest.id}`}
                    onClick={onOpenHistory}
                >
                    <HistoryIcon data-icon="inline-start" />
                    Ver histórico
                </Button>
            </div>
        </div>
    );
}

function ExportPanel({
    activeExportRequest,
    latestFinishedExportRequest,
    exportRequests,
    requestingExport,
    onRequestExport,
    onOpenHistory,
}) {
    return (
        <div id="users-export-panel" className="rounded-2xl border border-primary/20 bg-primary/5 p-4 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 className="flex items-center gap-2 text-sm font-medium">
                        <MailCheckIcon className="size-4 text-muted-foreground" />
                        Exportação CSV
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Solicite um CSV de usuários e baixe o arquivo quando estiver pronto.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        size="sm"
                        className="min-h-11 shadow-sm shadow-primary/10"
                        onClick={onRequestExport}
                        disabled={requestingExport || !!activeExportRequest}
                    >
                        <FileDownIcon data-icon="inline-start" />
                        {requestingExport ? 'Solicitando...' : 'Solicitar exportação'}
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant={latestFinishedExportRequest ? 'outline' : 'ghost'}
                        className="min-h-11"
                        aria-label="Ver histórico de exportações CSV"
                        onClick={onOpenHistory}
                    >
                        <HistoryIcon data-icon="inline-start" />
                        Histórico
                    </Button>
                </div>
            </div>
            <div className="mt-3 border-t pt-3">
                {activeExportRequest ? (
                    <ExportRequestSummary exportRequest={activeExportRequest} framed={false} />
                ) : latestFinishedExportRequest ? (
                    <FinishedExportSummary
                        exportRequest={latestFinishedExportRequest}
                        onOpenHistory={onOpenHistory}
                    />
                ) : exportRequests.length > 0 ? (
                    <div className="flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                        <span>Nenhuma exportação em andamento.</span>
                        <span>Os resultados mais recentes estão disponíveis no histórico.</span>
                    </div>
                ) : (
                    <div className="flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                        <span>Nenhuma exportação solicitada ainda.</span>
                        <span>Use Solicitar exportação para iniciar.</span>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function Index({ users, filters }) {
    const [deleteUser, setDeleteUser] = useState(null);
    const [search, setSearch] = useState(filters.search || '');
    const [exportRequests, setExportRequests] = useState([]);
    const [importRequests, setImportRequests] = useState([]);
    const [requestingExport, setRequestingExport] = useState(false);
    const [exportPanelOpen, setExportPanelOpen] = useState(false);
    const [exportHistoryOpen, setExportHistoryOpen] = useState(false);
    const [importHistoryOpen, setImportHistoryOpen] = useState(false);

    const fetchExports = useCallback(() => {
        return fetch('/users/exports', {
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
        })
            .then((response) => response.json())
            .then((data) => setExportRequests(data.exports ?? []))
            .catch(() => {});
    }, []);

    const fetchImports = useCallback(() => {
        return fetch('/users/imports', {
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
        })
            .then((response) => response.json())
            .then((data) => setImportRequests(data.imports ?? []))
            .catch(() => {});
    }, []);

    useEffect(() => {
        fetchExports();
        fetchImports();
    }, [fetchExports, fetchImports]);

    useEffect(() => {
        const handleImportStatusChanged = (event) => {
            setImportRequests((current) => mergeImport(current, event.detail?.payload?.import));
        };

        const handleNotification = (event) => {
            const notification = event.detail?.notification;

            if (isExportNotification(notification)) {
                fetchExports();
            }

            if (isImportNotification(notification)) {
                fetchImports();
            }
        };

        const recentEvents = (window.__recentNotificationEvents ?? []).filter((event) => (
            Date.now() - event.receivedAt < recentEventWindowMs
        ));

        if (recentEvents.some((event) => isExportNotification(event.notification))) {
            fetchExports();
        }

        if (recentEvents.some((event) => isImportNotification(event.notification))) {
            fetchImports();
        }

        (window.__recentUserImportStatusEvents ?? [])
            .filter((event) => Date.now() - event.receivedAt < recentEventWindowMs)
            .forEach((event) => {
                setImportRequests((current) => mergeImport(current, event.payload?.import));
            });

        window.addEventListener('user-import:status-changed', handleImportStatusChanged);
        window.addEventListener('notifications:received', handleNotification);

        return () => {
            window.removeEventListener('user-import:status-changed', handleImportStatusChanged);
            window.removeEventListener('notifications:received', handleNotification);
        };
    }, [fetchExports, fetchImports]);

    function handleSearch(e) {
        e.preventDefault();
        router.visit('/users', {
            data: { search },
            preserveState: true,
            replace: true,
        });
    }

    function requestExport() {
        setRequestingExport(true);
        router.post('/users/exports', {}, {
            preserveScroll: true,
            onSuccess: () => fetchExports(),
            onFinish: () => setRequestingExport(false),
        });
    }

    const activeExportRequest = exportRequests.find((exportRequest) => (
        activeExportStatuses.includes(exportRequest.status)
    ));
    const latestExportRequest = exportRequests[0];
    const latestFinishedExportRequest = latestExportRequest && finishedExportStatuses.includes(latestExportRequest.status)
        ? latestExportRequest
        : null;
    const exportPanelVisible = exportPanelOpen || !!activeExportRequest;
    const latestExportTone = latestExportRequest?.status === 'failed'
        ? 'danger'
        : latestExportRequest?.status === 'completed'
            ? 'success'
            : 'muted';
    const activeImportRequest = importRequests.find((importRequest) => (
        activeImportStatuses.includes(importRequest.status)
    ));
    const latestImportRequest = importRequests[0];
    const totalUsers = users.total ?? users.data.length;
    const adminCount = users.data.filter((user) => user.is_admin).length;

    useEffect(() => {
        if (activeExportRequest) {
            setExportPanelOpen(true);
        }
    }, [activeExportRequest]);

    return (
        <>
            <section className="grid gap-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="max-w-2xl">
                        <Badge variant="secondary" className="mb-3">
                            <UsersIcon data-icon="inline-start" />
                            Diretório administrativo
                        </Badge>
                        <h1 className="text-3xl font-semibold tracking-tight">Usuários</h1>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            Pesquise contas, mantenha dados de perfil e exporte usuários sem sair do diretório.
                        </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row lg:justify-end">
                        <Button
                            variant={exportPanelVisible ? 'secondary' : 'outline'}
                            className="min-h-11 border-primary/25 text-primary hover:bg-primary/10"
                            aria-expanded={exportPanelVisible}
                            aria-controls="users-export-panel"
                            onClick={() => setExportPanelOpen((open) => !open)}
                        >
                            <FileDownIcon data-icon="inline-start" />
                            {exportPanelVisible ? 'Ocultar exportação' : 'Exportar CSV'}
                            {!exportPanelVisible && latestFinishedExportRequest && (
                                <Badge variant={exportBadgeVariant(latestFinishedExportRequest.status)} className="ml-1">
                                    {latestFinishedExportRequest.status === 'completed' ? 'Disponível' : 'Falhou'}
                                </Badge>
                            )}
                        </Button>
                        <Button
                            variant="outline"
                            className="min-h-11 border-primary/25 text-primary hover:bg-primary/10"
                            nativeButton={false}
                            render={<Link href="/users/imports/create" />}
                        >
                            <FileUpIcon data-icon="inline-start" />
                            Importar CSV
                            {latestImportRequest?.status === 'previewed' && (
                                <Badge variant="outline" className="ml-1">
                                    Preview
                                </Badge>
                            )}
                            {activeImportRequest && (
                                <Badge variant="outline" className="ml-1">
                                    Processando
                                </Badge>
                            )}
                        </Button>
                        <Button className="min-h-11 shadow-sm shadow-primary/10" nativeButton={false} render={<Link href="/users/create" />}>
                            <PlusIcon data-icon="inline-start" />
                            Criar usuário
                        </Button>
                    </div>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                    <MetricTile
                        label="Total de usuários"
                        value={totalUsers.toLocaleString('pt-BR')}
                        icon={UsersIcon}
                        tone="info"
                    />
                    <MetricTile
                        label="Administradores visíveis"
                        value={adminCount.toLocaleString('pt-BR')}
                        helper="Contas com perfil administrativo"
                        icon={ShieldCheckIcon}
                        tone="warning"
                    />
                    <MetricTile
                        label="Última exportação"
                        value={latestExportRequest ? exportStatusLabel(latestExportRequest.status) : 'Não solicitada'}
                        helper={latestExportRequest ? formatExportTime(latestExportRequest.created_at) : 'Use Exportar CSV para iniciar'}
                        icon={latestExportRequest?.status === 'failed' ? XCircleIcon : latestExportRequest?.status === 'completed' ? CheckCircle2Icon : ClockIcon}
                        tone={latestExportTone}
                    />
                </div>
            </section>

            {exportPanelVisible && (
                <ExportPanel
                    activeExportRequest={activeExportRequest}
                    latestFinishedExportRequest={latestFinishedExportRequest}
                    exportRequests={exportRequests}
                    requestingExport={requestingExport}
                    onRequestExport={requestExport}
                    onOpenHistory={() => setExportHistoryOpen(true)}
                />
            )}

            {latestImportRequest && (
                <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h2 className="flex items-center gap-2 text-sm font-medium">
                            <FileUpIcon className="size-4 text-muted-foreground" />
                            Última importação
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {latestImportRequest.original_filename} · {formatImportSummary(latestImportRequest)}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Badge variant={importBadgeVariant(latestImportRequest.status)}>
                            {importStatusLabel(latestImportRequest.status)}
                        </Badge>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="min-h-11"
                            onClick={() => setImportHistoryOpen(true)}
                        >
                            <HistoryIcon data-icon="inline-start" />
                            Histórico
                        </Button>
                    </div>
                </div>
            )}

            <form onSubmit={handleSearch} className="rounded-2xl border bg-card p-3 shadow-sm">
                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Label htmlFor="users-search" className="sr-only">
                            Pesquisar usuários por nome da conta ou email
                        </Label>
                        <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            id="users-search"
                            placeholder="Pesquisar por nome da conta ou email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="min-h-11 pl-9"
                        />
                    </div>
                    <Button type="submit" variant="outline" className="min-h-11">
                        Pesquisar
                    </Button>
                    {filters.search && (
                        <Button
                            type="button"
                            variant="ghost"
                            className="min-h-11"
                            onClick={() => {
                                setSearch('');
                                router.visit('/users');
                            }}
                        >
                            Limpar
                        </Button>
                    )}
                </div>
            </form>

            {users.data.length === 0 ? (
                <Empty className="border bg-card py-12">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <UserRoundXIcon />
                        </EmptyMedia>
                        <EmptyTitle>Nenhum usuário encontrado</EmptyTitle>
                        <EmptyDescription>
                            {filters.search ? 'Nenhuma conta correspondeu a esta pesquisa.' : 'Crie a primeira conta gerenciada para começar.'}
                        </EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            {filters.search && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="min-h-11"
                                    onClick={() => {
                                        setSearch('');
                                        router.visit('/users');
                                    }}
                                >
                                    Limpar pesquisa
                                </Button>
                            )}
                            <Button className="min-h-11" nativeButton={false} render={<Link href="/users/create" />}>
                                <PlusIcon data-icon="inline-start" />
                                Criar usuário
                            </Button>
                        </div>
                    </EmptyContent>
                </Empty>
            ) : (
                <>
                    <div className="grid gap-3 md:hidden">
                        {users.data.map((user) => (
                            <div key={user.id} className="rounded-2xl border bg-card p-4 shadow-sm">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Link href={`/users/${user.id}`} className="truncate font-medium hover:underline">
                                                {user.name}
                                            </Link>
                                            {user.is_admin && (
                                                <Badge variant="secondary">
                                                    <ShieldCheckIcon data-icon="inline-start" />
                                                    Administrador
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="mt-1 truncate text-sm text-muted-foreground">
                                            {user.user_profile?.display_name || 'Sem nome de exibição'}
                                        </p>
                                        <p className="truncate text-sm text-muted-foreground">
                                            {user.user_profile?.email || 'Sem email'}
                                        </p>
                                    </div>
                                    <Badge variant="outline">
                                        {formatLocalDate(user.created_at)}
                                    </Badge>
                                </div>
                                <div className="mt-4 grid grid-cols-3 gap-2">
                                    <Button
                                        variant="default"
                                        size="sm"
                                        className="min-h-11"
                                        nativeButton={false}
                                        render={<Link href={`/users/${user.id}`} />}
                                    >
                                        <UserRoundIcon data-icon="inline-start" />
                                        Ver
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="min-h-11"
                                        nativeButton={false}
                                        render={<Link href={`/users/${user.id}/edit`} />}
                                    >
                                        <PencilIcon data-icon="inline-start" />
                                        Editar
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="min-h-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => setDeleteUser(user)}
                                    >
                                        <TrashIcon data-icon="inline-start" />
                                        Excluir
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="hidden overflow-hidden rounded-2xl border bg-card shadow-sm md:block">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Conta</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Perfil</TableHead>
                                    <TableHead>Criado em</TableHead>
                                    <TableHead className="w-24">Ações</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.data.map((user) => (
                                    <TableRow key={user.id}>
                                        <TableCell>
                                            <div className="min-w-0">
                                                <Link href={`/users/${user.id}`} className="font-medium hover:underline">
                                                    {user.name}
                                                </Link>
                                                <p className="text-xs text-muted-foreground">
                                                    {user.user_profile?.display_name || 'Sem nome de exibição'}
                                                </p>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">{user.user_profile?.email || 'Sem email'}</TableCell>
                                        <TableCell>
                                            <Badge variant={user.is_admin ? 'secondary' : 'outline'}>
                                                {user.is_admin ? 'Administrador' : 'Usuário'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary">
                                                {formatLocalDate(user.created_at)}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-11"
                                                    aria-label={`Ver ${user.name}`}
                                                    nativeButton={false}
                                                    render={<Link href={`/users/${user.id}`} />}
                                                >
                                                    <UserRoundIcon />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-11"
                                                    aria-label={`Editar ${user.name}`}
                                                    nativeButton={false}
                                                    render={<Link href={`/users/${user.id}/edit`} />}
                                                >
                                                    <PencilIcon />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-11"
                                                    aria-label={`Excluir ${user.name}`}
                                                    onClick={() => setDeleteUser(user)}
                                                >
                                                    <TrashIcon />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </>
            )}

            <LaravelPagination paginator={users} />

            <AlertDialog open={!!deleteUser} onOpenChange={(open) => !open && setDeleteUser(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir usuário</AlertDialogTitle>
                        <AlertDialogDescription>
                            Tem certeza de que deseja excluir{' '}
                            <span className="font-medium text-foreground">{deleteUser?.name}</span>?
                            Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={() => {
                                if (deleteUser) {
                                    router.delete(`/users/${deleteUser.id}`);
                                    setDeleteUser(null);
                                }
                            }}
                        >
                            Excluir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <Sheet open={exportHistoryOpen} onOpenChange={setExportHistoryOpen}>
                <SheetContent className="w-full sm:max-w-lg">
                    <SheetHeader>
                        <SheetTitle>Histórico de exportações CSV</SheetTitle>
                        <SheetDescription>
                            Solicitações recentes de exportação e seus status de entrega.
                        </SheetDescription>
                    </SheetHeader>
                    <div className="flex-1 overflow-y-auto px-4 pb-4">
                        {exportRequests.length === 0 ? (
                            <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                                Nenhuma exportação solicitada ainda.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {exportRequests.map((exportRequest) => (
                                    <ExportRequestSummary key={exportRequest.id} exportRequest={exportRequest} />
                                ))}
                            </div>
                        )}
                    </div>
                </SheetContent>
            </Sheet>

            <Sheet open={importHistoryOpen} onOpenChange={setImportHistoryOpen}>
                <SheetContent className="w-full sm:max-w-lg">
                    <SheetHeader>
                        <SheetTitle>Histórico de importações CSV</SheetTitle>
                        <SheetDescription>
                            Arquivos recentes enviados para criação ou atualização de usuários.
                        </SheetDescription>
                    </SheetHeader>
                    <div className="flex-1 overflow-y-auto px-4 pb-4">
                        {importRequests.length === 0 ? (
                            <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                                Nenhuma importação enviada ainda.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {importRequests.map((importRequest) => (
                                    <div key={importRequest.id} className="rounded-md border bg-muted/30 p-3">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium">{importRequest.original_filename}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {formatImportSummary(importRequest)}
                                                </p>
                                            </div>
                                            <Badge variant={importBadgeVariant(importRequest.status)}>
                                                {importStatusLabel(importRequest.status)}
                                            </Badge>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </SheetContent>
            </Sheet>
        </>
    );
}

Index.layout = (page) => <AuthenticatedLayout>{page}</AuthenticatedLayout>;
