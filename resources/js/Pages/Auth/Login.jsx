import { Link, useForm } from '@inertiajs/react';
import AuthLayout from '@/Layouts/AuthLayout';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        password: '',
        remember: false,
    });

    function submit(e) {
        e.preventDefault();
        post('/login');
    }

    return (
        <AuthLayout
            eyebrow="Boas-vindas"
            title="Entre no seu espaço de trabalho"
            description="Use o nome da conta e a senha para acessar o painel."
            footer={(
                <p className="text-center text-sm text-muted-foreground">
                    Ainda não tem uma conta?{' '}
                    <Link href="/register" className="font-medium text-primary underline underline-offset-4 hover:text-primary/80">
                        Cadastre-se
                    </Link>
                </p>
            )}
        >
            <form onSubmit={submit} className="flex flex-col gap-5">
                <FieldGroup>
                    <Field data-invalid={errors.name ? true : undefined}>
                        <FieldLabel htmlFor="name">Nome da conta</FieldLabel>
                        <Input
                            id="name"
                            type="text"
                            name="name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            autoComplete="username"
                            placeholder="test@example.com"
                            aria-invalid={errors.name ? true : undefined}
                        />
                        <FieldDescription>
                            Este é o identificador salvo na sua conta de usuário.
                        </FieldDescription>
                        <FieldError errors={errors.name ? [{ message: errors.name }] : undefined} />
                    </Field>
                    <Field data-invalid={errors.password ? true : undefined}>
                        <FieldLabel htmlFor="password">Senha</FieldLabel>
                        <Input
                            id="password"
                            type="password"
                            name="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            autoComplete="current-password"
                            placeholder="Digite sua senha"
                            aria-invalid={errors.password ? true : undefined}
                        />
                        <FieldError errors={errors.password ? [{ message: errors.password }] : undefined} />
                    </Field>
                    <Field orientation="horizontal" className="rounded-xl border bg-muted/30 p-3">
                        <Checkbox
                            id="remember"
                            checked={data.remember}
                            onCheckedChange={(checked) => setData('remember', checked === true)}
                        />
                        <FieldContent>
                            <FieldLabel htmlFor="remember">Manter-me conectado</FieldLabel>
                            <FieldDescription>Use somente em dispositivos confiáveis.</FieldDescription>
                        </FieldContent>
                    </Field>
                </FieldGroup>
                <Button type="submit" className="w-full" disabled={processing}>
                    {processing ? 'Entrando...' : 'Entrar'}
                </Button>
            </form>
        </AuthLayout>
    );
}
