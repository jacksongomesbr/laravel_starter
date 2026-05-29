import { Link, useForm } from '@inertiajs/react';

import AuthLayout from '@/Layouts/AuthLayout';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export default function SetupPassword({ email, token, expired }) {
    const { data, setData, post, processing, errors } = useForm({
        email: email ?? '',
        token: token ?? '',
        password: '',
        password_confirmation: '',
    });

    function submit(e) {
        e.preventDefault();
        post('/register/setup-password');
    }

    if (expired) {
        return (
            <AuthLayout
                eyebrow="Link expirado"
                title="Solicite um novo link"
                description="Este link de definição de senha expirou ou já foi usado."
                footer={(
                    <p className="text-center text-sm text-muted-foreground">
                        Volte ao{' '}
                        <Link href="/register" className="font-medium text-primary underline underline-offset-4 hover:text-primary/80">
                            cadastro
                        </Link>
                        {' '}para reenviar o link.
                    </p>
                )}
            >
                <Button className="w-full" nativeButton={false} render={<Link href="/register" />}>
                    Solicitar novo link
                </Button>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            eyebrow="Definição de senha"
            title="Crie sua senha de acesso"
            description="Depois de definir a senha, sua conta estará pronta para login."
            footer={(
                <p className="text-center text-sm text-muted-foreground">
                    Já concluiu esta etapa?{' '}
                    <Link href="/login" className="font-medium text-primary underline underline-offset-4 hover:text-primary/80">
                        Entrar
                    </Link>
                </p>
            )}
        >
            <form onSubmit={submit} className="flex flex-col gap-5">
                <FieldGroup>
                    <Field>
                        <FieldLabel htmlFor="email">Email</FieldLabel>
                        <Input id="email" type="email" value={data.email} readOnly />
                        <FieldDescription>Este é o email vinculado ao link recebido.</FieldDescription>
                    </Field>
                    <Field data-invalid={errors.password ? true : undefined}>
                        <FieldLabel htmlFor="password">Senha</FieldLabel>
                        <Input
                            id="password"
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            autoComplete="new-password"
                            placeholder="Crie uma senha forte"
                            aria-invalid={errors.password ? true : undefined}
                        />
                        <FieldError errors={errors.password ? [{ message: errors.password }] : undefined} />
                    </Field>
                    <Field data-invalid={errors.password_confirmation ? true : undefined}>
                        <FieldLabel htmlFor="password_confirmation">Confirmar senha</FieldLabel>
                        <Input
                            id="password_confirmation"
                            type="password"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            autoComplete="new-password"
                            placeholder="Repita sua senha"
                            aria-invalid={errors.password_confirmation ? true : undefined}
                        />
                        <FieldError errors={errors.password_confirmation ? [{ message: errors.password_confirmation }] : undefined} />
                    </Field>
                    <FieldError errors={errors.token ? [{ message: errors.token }] : undefined} />
                </FieldGroup>
                <Button type="submit" className="w-full" disabled={processing}>
                    {processing ? 'Definindo senha...' : 'Definir senha'}
                </Button>
            </form>
        </AuthLayout>
    );
}
