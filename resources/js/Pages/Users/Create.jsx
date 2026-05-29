import { Link, useForm } from '@inertiajs/react';
import { ArrowLeftIcon, KeyRoundIcon, SaveIcon } from 'lucide-react';

import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export default function Create() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        display_name: '',
        email: '',
        password: '',
        generate_password: false,
        identification_document: '',
        phone_number: '',
        avatar_url: '',
        is_admin: false,
    });

    function submit(e) {
        e.preventDefault();
        post('/users');
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/users" />}>
                    <ArrowLeftIcon data-icon="inline-start" />
                    Voltar
                </Button>
                <h1 className="text-2xl font-semibold">Criar usuário</h1>
            </div>

            <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)]">
                <Card>
                    <CardHeader>
                        <CardTitle>Dados do usuário</CardTitle>
                        <CardDescription>Adicione as informações cadastrais e de perfil.</CardDescription>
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
                                <CardTitle>Senha e acesso</CardTitle>
                                <CardDescription>Defina como o novo usuário acessará a conta.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <FieldGroup>
                            <Field orientation="horizontal">
                                <Checkbox
                                    id="generate_password"
                                    checked={data.generate_password}
                                    onCheckedChange={(checked) => setData('generate_password', checked === true)}
                                />
                                <div className="grid gap-1">
                                    <FieldLabel htmlFor="generate_password">Gerar senha automaticamente</FieldLabel>
                                    <FieldDescription>A senha gerada será exibida uma única vez após a criação.</FieldDescription>
                                </div>
                            </Field>
                            <Field
                                data-invalid={errors.password ? true : undefined}
                                data-disabled={data.generate_password ? true : undefined}
                            >
                                <FieldLabel htmlFor="password">Senha</FieldLabel>
                                <Input
                                    id="password"
                                    type="password"
                                    value={data.generate_password ? '' : data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    disabled={data.generate_password}
                                    autoComplete="new-password"
                                    placeholder={data.generate_password ? 'Será gerada automaticamente' : ''}
                                    aria-invalid={errors.password ? true : undefined}
                                />
                                <FieldError errors={errors.password ? [{ message: errors.password }] : undefined} />
                            </Field>
                            <Field orientation="horizontal">
                                <Checkbox
                                    id="is_admin"
                                    checked={data.is_admin}
                                    onCheckedChange={(checked) => setData('is_admin', checked === true)}
                                />
                                <div className="grid gap-1">
                                    <FieldLabel htmlFor="is_admin">Administrador</FieldLabel>
                                    <FieldDescription>Permite gerenciar usuários, exportações e eventos administrativos.</FieldDescription>
                                </div>
                            </Field>
                        </FieldGroup>
                    </CardContent>
                </Card>

                <div className="flex gap-2 xl:col-span-2">
                    <Button type="submit" disabled={processing} className="min-h-11">
                        <SaveIcon data-icon="inline-start" />
                        Criar usuário
                    </Button>
                    <Button variant="outline" className="min-h-11" nativeButton={false} render={<Link href="/users" />}>
                        Cancelar
                    </Button>
                </div>
            </form>
        </div>
    );
}

Create.layout = (page) => <AuthenticatedLayout>{page}</AuthenticatedLayout>;
