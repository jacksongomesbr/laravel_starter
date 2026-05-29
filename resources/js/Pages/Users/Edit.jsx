import { Link, router, useForm } from '@inertiajs/react';
import { ArrowLeftIcon, CalendarClockIcon, KeyRoundIcon, MailCheckIcon, SaveIcon } from 'lucide-react';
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
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { formatLocalDateTime } from '@/lib/datetime';

export default function Edit({ user, generated_password }) {
    const [showPassword, setShowPassword] = useState(!!generated_password);
    const [setupLinkSending, setSetupLinkSending] = useState(false);

    const { data, setData, put, processing, errors, reset } = useForm({
        name: user.name,
        display_name: user.profile?.display_name ?? '',
        email: user.profile?.email ?? '',
        password: '',
        password_confirmation: '',
        identification_document: user.profile?.identification_document ?? '',
        phone_number: user.profile?.phone_number ?? '',
        avatar_url: user.profile?.avatar_url ?? '',
        is_admin: user.is_admin ?? false,
    });

    function submit(e) {
        e.preventDefault();
        put(`/users/${user.id}`, {
            onSuccess: () => reset('password', 'password_confirmation'),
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
            <div className="flex items-center gap-4">
                <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/users/${user.id}`} />}>
                    <ArrowLeftIcon data-icon="inline-start" />
                    Voltar
                </Button>
                <h1 className="text-2xl font-semibold">Editar usuário</h1>
            </div>

            <AlertDialog open={showPassword} onOpenChange={setShowPassword}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Senha gerada</AlertDialogTitle>
                        <AlertDialogDescription>
                            Guarde esta senha agora; ela não será exibida novamente.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="rounded-lg border bg-muted/50 px-4 py-3 font-mono text-lg text-center select-all">
                        {generated_password}
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogAction>Já guardei</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <section aria-label="Informações do registro" className="grid gap-3 sm:grid-cols-2">
                <Card>
                    <CardContent className="flex items-center gap-3 p-4">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <CalendarClockIcon className="size-5" aria-hidden="true" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Criado em</p>
                            <time className="font-medium" dateTime={user.created_at}>
                                {formatLocalDateTime(user.created_at)}
                            </time>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="flex items-center gap-3 p-4">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <CalendarClockIcon className="size-5" aria-hidden="true" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Atualizado em</p>
                            <time className="font-medium" dateTime={user.updated_at}>
                                {formatLocalDateTime(user.updated_at)}
                            </time>
                        </div>
                    </CardContent>
                </Card>
            </section>

            <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)]">
                <Card>
                    <CardHeader>
                        <CardTitle>Dados do usuário</CardTitle>
                        <CardDescription>Atualize as informações cadastrais e de perfil.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <FieldGroup className="grid gap-4 md:grid-cols-2">
                            <Field data-invalid={errors.name ? true : undefined}>
                                <FieldLabel htmlFor="name">Nome da conta</FieldLabel>
                                <Input
                                    id="name"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    aria-invalid={errors.name ? true : undefined}
                                />
                                <FieldError errors={errors.name ? [{ message: errors.name }] : undefined} />
                            </Field>
                            <Field data-invalid={errors.display_name ? true : undefined}>
                                <FieldLabel htmlFor="display_name">Nome de exibição</FieldLabel>
                                <Input
                                    id="display_name"
                                    value={data.display_name}
                                    onChange={(e) => setData('display_name', e.target.value)}
                                    aria-invalid={errors.display_name ? true : undefined}
                                />
                                <FieldError errors={errors.display_name ? [{ message: errors.display_name }] : undefined} />
                            </Field>
                            <Field data-invalid={errors.email ? true : undefined}>
                                <FieldLabel htmlFor="email">Email</FieldLabel>
                                <Input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    aria-invalid={errors.email ? true : undefined}
                                />
                                <FieldError errors={errors.email ? [{ message: errors.email }] : undefined} />
                            </Field>
                            <Field data-invalid={errors.identification_document ? true : undefined}>
                                <FieldLabel htmlFor="identification_document">Documento de identificação</FieldLabel>
                                <Input
                                    id="identification_document"
                                    value={data.identification_document}
                                    onChange={(e) => setData('identification_document', e.target.value)}
                                    aria-invalid={errors.identification_document ? true : undefined}
                                />
                                <FieldError errors={errors.identification_document ? [{ message: errors.identification_document }] : undefined} />
                            </Field>
                            <Field data-invalid={errors.phone_number ? true : undefined}>
                                <FieldLabel htmlFor="phone_number">Telefone</FieldLabel>
                                <Input
                                    id="phone_number"
                                    type="tel"
                                    value={data.phone_number}
                                    onChange={(e) => setData('phone_number', e.target.value)}
                                    aria-invalid={errors.phone_number ? true : undefined}
                                />
                                <FieldError errors={errors.phone_number ? [{ message: errors.phone_number }] : undefined} />
                            </Field>
                            <Field data-invalid={errors.avatar_url ? true : undefined}>
                                <FieldLabel htmlFor="avatar_url">URL do avatar</FieldLabel>
                                <Input
                                    id="avatar_url"
                                    type="url"
                                    value={data.avatar_url}
                                    onChange={(e) => setData('avatar_url', e.target.value)}
                                    aria-invalid={errors.avatar_url ? true : undefined}
                                />
                                <FieldError errors={errors.avatar_url ? [{ message: errors.avatar_url }] : undefined} />
                            </Field>
                            <Field orientation="horizontal" className="md:col-span-2">
                                <Checkbox
                                    id="is_admin"
                                    checked={data.is_admin}
                                    onCheckedChange={(checked) => setData('is_admin', checked === true)}
                                />
                                <FieldLabel htmlFor="is_admin">Administrador</FieldLabel>
                            </Field>
                        </FieldGroup>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-start gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-200">
                                <KeyRoundIcon className="size-5" aria-hidden="true" />
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <CardTitle>Senha do usuário</CardTitle>
                                    {user.password_setup_required && (
                                        <Badge variant="secondary">Cadastro pendente</Badge>
                                    )}
                                </div>
                                <CardDescription>
                                    {user.password_setup_required
                                        ? 'Este usuário ainda precisa definir a senha pelo link enviado por email.'
                                        : 'Defina uma nova senha somente quando necessário.'}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <FieldGroup>
                            {user.password_setup_required && (
                                <div className="rounded-lg border bg-muted/30 p-3">
                                    <div className="flex flex-col gap-3">
                                        <div className="flex items-start gap-3">
                                            <MailCheckIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                                            <div>
                                                <p className="text-sm font-medium">Link de definição de senha</p>
                                                <p className="mt-1 text-sm text-muted-foreground">
                                                    Edite o email nos dados do usuário, salve e reenvie o link se o cadastro foi iniciado com email incorreto.
                                                </p>
                                            </div>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={setupLinkSending}
                                            onClick={resendPasswordSetupLink}
                                        >
                                            <MailCheckIcon data-icon="inline-start" />
                                            {setupLinkSending ? 'Enviando...' : 'Reenviar link'}
                                        </Button>
                                    </div>
                                </div>
                            )}
                            <Field data-invalid={errors.password ? true : undefined}>
                                <FieldLabel htmlFor="password">Nova senha</FieldLabel>
                                <Input
                                    id="password"
                                    type="password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    autoComplete="new-password"
                                    placeholder="Deixe em branco para manter a atual"
                                    aria-invalid={errors.password ? true : undefined}
                                />
                                <FieldDescription>Preencha apenas se quiser substituir a senha atual.</FieldDescription>
                                <FieldError errors={errors.password ? [{ message: errors.password }] : undefined} />
                            </Field>
                            <Field data-invalid={errors.password_confirmation ? true : undefined}>
                                <FieldLabel htmlFor="password_confirmation">Confirmar nova senha</FieldLabel>
                                <Input
                                    id="password_confirmation"
                                    type="password"
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    autoComplete="new-password"
                                    aria-invalid={errors.password_confirmation ? true : undefined}
                                />
                                <FieldError errors={errors.password_confirmation ? [{ message: errors.password_confirmation }] : undefined} />
                            </Field>
                        </FieldGroup>
                    </CardContent>
                </Card>

                <div className="flex gap-2 xl:col-span-2">
                    <Button type="submit" disabled={processing} className="min-h-11">
                        <SaveIcon data-icon="inline-start" />
                        Salvar alterações
                    </Button>
                    <Button variant="outline" className="min-h-11" nativeButton={false} render={<Link href="/users" />}>
                        Cancelar
                    </Button>
                </div>
            </form>
        </div>
    );
}

Edit.layout = (page) => <AuthenticatedLayout>{page}</AuthenticatedLayout>;
