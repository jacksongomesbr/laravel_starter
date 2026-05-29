import { router } from '@inertiajs/react';
import {
    CheckCircle2Icon,
    HistoryIcon,
    UploadIcon,
    XCircleIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatLocalDateTime } from '@/lib/datetime';
import { cn } from '@/lib/utils';

const activeImportStatuses = ['processing'];
const recentEventWindowMs = 60_000;

function importStatusLabel(status) {
    return {
        uploaded: 'Enviada',
        previewed: 'Aguardando confirmação',
        processing: 'Processando',
        completed: 'Concluída',
        failed: 'Falhou',
    }[status] ?? status;
}

function importBadgeVariant(status) {
    if (status === 'completed') return 'secondary';
    if (status === 'failed') return 'destructive';
    return 'outline';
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

function SummaryTile({ label, value, tone = 'muted' }) {
    return (
        <div
            className={cn(
                'rounded-xl border bg-background/80 p-3 shadow-sm',
                tone === 'success' && 'border-primary/20 bg-primary/5',
                tone === 'danger' && 'border-destructive/20 bg-destructive/5',
            )}
        >
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-xl font-semibold">{value}</p>
        </div>
    );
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

export default function ImportUsers({ imports: initialImports, draft: initialDraft }) {
    const [imports, setImports] = useState(initialImports ?? []);
    const [draft, setDraft] = useState(initialDraft ?? null);
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [confirmingImport, setConfirmingImport] = useState(false);
    const latestImport = imports[0] ?? null;
    const activeImport = imports.find((importRequest) => activeImportStatuses.includes(importRequest.status));
    const canConfirm = draft && draft.valid_rows > 0 && draft.failed_rows === 0;

    useEffect(() => {
        setImports(initialImports ?? []);
    }, [initialImports]);

    useEffect(() => {
        setDraft(initialDraft ?? null);
    }, [initialDraft]);

    const fetchImports = useCallback(() => {
        return fetch('/users/imports', {
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
        })
            .then((response) => response.json())
            .then((data) => setImports(data.imports ?? []))
            .catch(() => {});
    }, []);

    useEffect(() => {
        fetchImports();
    }, [fetchImports]);

    useEffect(() => {
        const handleStatusChanged = (event) => {
            setImports((current) => mergeImport(current, event.detail?.payload?.import));
        };

        const handleNotification = (event) => {
            const notification = event.detail?.notification;

            if (isImportNotification(notification)) {
                fetchImports();
            }
        };

        const recentImportEvent = (window.__recentNotificationEvents ?? []).some((event) => (
            Date.now() - event.receivedAt < recentEventWindowMs
            && isImportNotification(event.notification)
        ));

        if (recentImportEvent) {
            fetchImports();
        }

        (window.__recentUserImportStatusEvents ?? [])
            .filter((event) => Date.now() - event.receivedAt < recentEventWindowMs)
            .forEach((event) => {
                setImports((current) => mergeImport(current, event.payload?.import));
            });

        window.addEventListener('user-import:status-changed', handleStatusChanged);
        window.addEventListener('notifications:received', handleNotification);

        return () => {
            window.removeEventListener('user-import:status-changed', handleStatusChanged);
            window.removeEventListener('notifications:received', handleNotification);
        };
    }, [fetchImports]);

    function submit(e) {
        e.preventDefault();

        if (!file) return;

        setUploading(true);
        router.post('/users/imports/preview', { file }, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: (page) => {
                setDraft(page.props.draft ?? null);
                fetchImports();
            },
            onFinish: () => setUploading(false),
        });
    }

    function confirmImport() {
        setConfirmingImport(true);
        router.post('/users/imports/confirm', {}, {
            preserveScroll: true,
            onSuccess: (page) => {
                setDraft(page.props.draft ?? null);
                fetchImports();
            },
            onFinish: () => setConfirmingImport(false),
        });
    }

    return (
        <>
            <section className="grid gap-5">
                <div className="max-w-3xl">
                    <h1 className="text-3xl font-semibold tracking-tight">Importar usuários</h1>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        Envie um CSV, revise como os dados serão aplicados e confirme a importação sem misturar a prévia com a lista de usuários existentes.
                    </p>
                </div>
            </section>

            <section className="rounded-2xl border bg-card p-4 shadow-sm">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="max-w-3xl">
                        <h2 className="text-lg font-semibold">Arquivo CSV</h2>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            Use o CSV exportado pelo sistema ou os cabeçalhos: account_name, display_name, email, identification_document, phone_number, avatar_url, is_admin, is_active.
                        </p>
                    </div>
                    {latestImport && (
                        <Badge variant={importBadgeVariant(latestImport.status)}>
                            {importStatusLabel(latestImport.status)}
                        </Badge>
                    )}
                </div>

                <form onSubmit={submit} className="mt-4 rounded-lg border bg-muted/20 p-3">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                        <div className="min-w-0 flex-1">
                            <Label htmlFor="users-import-file">Arquivo CSV</Label>
                            <Input
                                id="users-import-file"
                                type="file"
                                accept=".csv,text/csv,text/plain"
                                className="mt-1 min-h-11"
                                disabled={uploading || !!activeImport}
                                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                            />
                        </div>
                        <Button type="submit" className="min-h-11" disabled={!file || uploading || !!activeImport}>
                            <UploadIcon data-icon="inline-start" />
                            {uploading ? 'Enviando...' : 'Enviar e pré-visualizar'}
                        </Button>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                        Novos usuários serão criados com definição de senha pendente. Usuários existentes serão atualizados pelo account_name.
                    </p>
                </form>
            </section>

            {activeImport && (
                <section className="rounded-2xl border border-primary/20 bg-primary/5 p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-semibold">Importação em processamento</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {activeImport.original_filename}. Você pode sair desta tela; a conclusão será enviada por notificação.
                            </p>
                        </div>
                        <Badge variant={importBadgeVariant(activeImport.status)}>
                            {importStatusLabel(activeImport.status)}
                        </Badge>
                    </div>
                </section>
            )}

            {draft && (
                <section className="grid gap-4 rounded-2xl border bg-card p-4 shadow-sm">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold">Prévia da importação</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Rascunho desta sessão · {draft.original_filename}
                            </p>
                        </div>
                        <Button
                            type="button"
                            className="min-h-11"
                            disabled={!canConfirm || confirmingImport}
                            onClick={confirmImport}
                        >
                            <CheckCircle2Icon data-icon="inline-start" />
                            {confirmingImport ? 'Confirmando...' : 'Confirmar importação'}
                        </Button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-4">
                        <SummaryTile label="Linhas válidas" value={draft.valid_rows} tone="success" />
                        <SummaryTile label="Com erro" value={draft.failed_rows} tone={draft.failed_rows > 0 ? 'danger' : 'muted'} />
                        <SummaryTile label="Criações" value={draft.created_rows} />
                        <SummaryTile label="Atualizações" value={draft.updated_rows} />
                    </div>

                    {draft.error_message && (
                        <p className="rounded-md border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
                            {draft.error_message}
                        </p>
                    )}

                    <div className="max-h-[440px] overflow-auto rounded-lg border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Linha</TableHead>
                                    <TableHead>Ação</TableHead>
                                    <TableHead>Conta</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {draft.preview_rows.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center text-muted-foreground">
                                            Nenhuma linha disponível para prévia.
                                        </TableCell>
                                    </TableRow>
                                ) : draft.preview_rows.map((row) => (
                                    <TableRow key={`${row.line}-${row.account_name}`}>
                                        <TableCell>{row.line}</TableCell>
                                        <TableCell>{row.action === 'create' ? 'Criar' : 'Atualizar'}</TableCell>
                                        <TableCell>{row.account_name}</TableCell>
                                        <TableCell>{row.email}</TableCell>
                                        <TableCell>
                                            {row.errors?.length > 0 ? (
                                                <span className="text-destructive">{row.errors.join(' ')}</span>
                                            ) : (
                                                <span className="text-muted-foreground">{row.is_active}</span>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </section>
            )}

            {latestImport && !draft && !activeImport && (
                <section
                    className={cn(
                        'rounded-2xl border p-4 shadow-sm',
                        latestImport.status === 'failed' ? 'border-destructive/20 bg-destructive/5' : 'bg-card',
                    )}
                >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold">
                                Última importação: {importStatusLabel(latestImport.status)}
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {latestImport.original_filename} · {formatImportSummary(latestImport)}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {formatLocalDateTime(latestImport.completed_at || latestImport.created_at)}
                            </p>
                        </div>
                        {latestImport.status === 'failed' ? (
                            <XCircleIcon className="size-5 text-destructive" />
                        ) : (
                            <CheckCircle2Icon className="size-5 text-primary" />
                        )}
                    </div>
                </section>
            )}

            <section className="rounded-2xl border bg-card p-4 shadow-sm">
                <div className="flex items-center gap-2">
                    <HistoryIcon className="size-4 text-muted-foreground" />
                    <h2 className="text-lg font-semibold">Histórico recente</h2>
                </div>
                <div className="mt-3 grid gap-2">
                    {imports.length === 0 ? (
                        <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                            Nenhuma importação enviada ainda.
                        </p>
                    ) : imports.map((importRequest) => (
                        <div key={importRequest.id} className="flex flex-col gap-2 rounded-md border bg-muted/20 p-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium">
                                    Solicitação #{importRequest.id} · {importRequest.original_filename}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {formatImportSummary(importRequest)}
                                </p>
                            </div>
                            <Badge variant={importBadgeVariant(importRequest.status)}>
                                {importStatusLabel(importRequest.status)}
                            </Badge>
                        </div>
                    ))}
                </div>
            </section>
        </>
    );
}

ImportUsers.layout = (page) => <AuthenticatedLayout>{page}</AuthenticatedLayout>;
