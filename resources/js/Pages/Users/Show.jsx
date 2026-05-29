import { Link, router } from '@inertiajs/react';
import {
    ArrowLeftIcon,
    BanIcon,
    CalendarClockIcon,
    CheckCircle2Icon,
    KeyRoundIcon,
    MailCheckIcon,
    PencilIcon,
    ShieldCheckIcon,
    UserRoundIcon,
} from 'lucide-react';
import { useState } from 'react';

import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatLocalDateTime } from '@/lib/datetime';

function Detail({ label, value }) {
    return (
        <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 font-medium">{value || 'Não informado'}</p>
        </div>
    );
}

function StatusTile({ label, value, icon: Icon, tone = 'primary' }) {
    return (
        <Card>
            <CardContent className="flex items-center gap-3 p-4">
                <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${tone === 'danger' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
                    <Icon className="size-5" aria-hidden="true" />
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="font-medium">{value}</p>
                </div>
            </CardContent>
        </Card>
    );
}

export default function Show({ user, generated_password }) {
    const [showPassword, setShowPassword] = useState(!!generated_password);
    const [statusChanging, setStatusChanging] = useState(false);
    const [setupLinkSending, setSetupLinkSending] = useState(false);

    function toggleStatus() {
        setStatusChanging(true);
        router.patch(`/users/${user.id}/status`, {}, {
            preserveScroll: true,
            onFinish: () => setStatusChanging(false),
        });
    }

    function resendPasswordSetupLink() {
        setSetupLinkSending(true);
        router.post(`/users/${user.id}/password-setup-link`, {}, {
            preserveScroll: true,
            onFinish: () => setSetupLinkSending(false),
        });
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/users" />}>
                        <ArrowLeftIcon data-icon="inline-start" />
                        Voltar
                    </Button>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-semibold">{user.profile?.display_name || user.name}</h1>
                            <Badge variant={user.is_active ? 'secondary' : 'destructive'}>
                                {user.is_active ? 'Ativo' : 'Desativado'}
                            </Badge>
                            {user.is_admin && <Badge variant="outline">Administrador</Badge>}
                            {user.password_setup_required && <Badge>Cadastro pendente</Badge>}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">{user.name}</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button variant="outline" nativeButton={false} render={<Link href={`/users/${user.id}/edit`} />}>
                        <PencilIcon data-icon="inline-start" />
                        Editar
                    </Button>
                    {user.password_setup_required && (
                        <Button variant="outline" disabled={setupLinkSending} onClick={resendPasswordSetupLink}>
                            <MailCheckIcon data-icon="inline-start" />
                            {setupLinkSending ? 'Enviando...' : 'Reenviar link'}
                        </Button>
                    )}
                    <Button variant={user.is_active ? 'destructive' : 'default'} disabled={statusChanging} onClick={toggleStatus}>
                        {user.is_active ? <BanIcon data-icon="inline-start" /> : <CheckCircle2Icon data-icon="inline-start" />}
                        {user.is_active ? 'Desativar' : 'Ativar'}
                    </Button>
                </div>
            </div>

            <AlertDialog open={showPassword} onOpenChange={setShowPassword}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Senha gerada</AlertDialogTitle>
                        <AlertDialogDescription>
                            Guarde esta senha agora; ela não será exibida novamente.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="rounded-lg border bg-muted/50 px-4 py-3 text-center font-mono text-lg select-all">
                        {generated_password}
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogAction>Já guardei</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <section aria-label="Resumo do usuário" className="grid gap-3 md:grid-cols-4">
                <StatusTile label="Conta" value={user.is_active ? 'Ativa' : 'Desativada'} icon={user.is_active ? CheckCircle2Icon : BanIcon} tone={user.is_active ? 'primary' : 'danger'} />
                <StatusTile label="Perfil" value={user.is_admin ? 'Administrador' : 'Usuário'} icon={ShieldCheckIcon} />
                <StatusTile label="Senha" value={user.password_setup_required ? 'Configuração pendente' : 'Definida'} icon={KeyRoundIcon} />
                <StatusTile label="Criado em" value={formatLocalDateTime(user.created_at)} icon={CalendarClockIcon} />
            </section>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)]">
                <Card>
                    <CardHeader>
                        <CardTitle>Dados do usuário</CardTitle>
                        <CardDescription>Informações cadastrais e de contato.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 md:grid-cols-2">
                        <Detail label="Nome da conta" value={user.name} />
                        <Detail label="Nome de exibição" value={user.profile?.display_name} />
                        <Detail label="Email" value={user.profile?.email} />
                        <Detail label="Documento de identificação" value={user.profile?.identification_document} />
                        <Detail label="Telefone" value={user.profile?.phone_number} />
                        <Detail label="URL do avatar" value={user.profile?.avatar_url} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-start gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <UserRoundIcon className="size-5" aria-hidden="true" />
                            </div>
                            <div>
                                <CardTitle>Administração</CardTitle>
                                <CardDescription>Ações rápidas e auditoria da conta.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <Detail label="Última atualização" value={formatLocalDateTime(user.updated_at)} />
                        <Detail label="Última alteração de senha" value={user.password_changed_at ? formatLocalDateTime(user.password_changed_at) : 'Não registrada'} />
                        <Detail label="Cadastro pendente" value={user.password_setup_required ? 'Sim' : 'Não'} />
                        <div className="grid gap-2 border-t pt-4">
                            <Button nativeButton={false} render={<Link href={`/users/${user.id}/edit`} />}>
                                <PencilIcon data-icon="inline-start" />
                                Editar usuário
                            </Button>
                            {user.password_setup_required && (
                                <Button variant="outline" disabled={setupLinkSending} onClick={resendPasswordSetupLink}>
                                    <MailCheckIcon data-icon="inline-start" />
                                    {setupLinkSending ? 'Enviando...' : 'Reenviar link de senha'}
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

Show.layout = (page) => <AuthenticatedLayout>{page}</AuthenticatedLayout>;
