import { Link, useForm } from '@inertiajs/react';
import { CheckCircle2Icon, MailCheckIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import AuthLayout from '@/Layouts/AuthLayout';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export default function Register({ registrationEmail, registeredAccountName, canCorrectRegistrationEmail = false }) {
    const [step, setStep] = useState('account');
    const [accountNameStatus, setAccountNameStatus] = useState('idle');
    const [accountNameError, setAccountNameError] = useState('');
    const [resendEmail, setResendEmail] = useState(registrationEmail ?? '');
    const [resendStatus, setResendStatus] = useState('idle');
    const [resendMessage, setResendMessage] = useState('');
    const [correctionEmail, setCorrectionEmail] = useState('');
    const [correctionStatus, setCorrectionStatus] = useState('idle');
    const [correctionMessage, setCorrectionMessage] = useState('');
    const [verifiedAccountName, setVerifiedAccountName] = useState('');

    const { data, setData, post, processing, errors } = useForm({
        name: registeredAccountName ?? '',
        display_name: '',
        email: registrationEmail ?? '',
    });

    useEffect(() => {
        if (errors.name) {
            setStep('account');
            setAccountNameStatus('error');
        }
    }, [errors.name]);

    useEffect(() => {
        if (registrationEmail) {
            setResendEmail(registrationEmail);
        }
    }, [registrationEmail]);

    function updateAccountName(value) {
        setData('name', value);

        if (value !== verifiedAccountName) {
            setStep('account');
            setAccountNameStatus('idle');
            setAccountNameError('');
            setVerifiedAccountName('');
        }
    }

    function accountNameFieldErrors() {
        const message = accountNameError || errors.name;

        return message ? [{ message }] : undefined;
    }

    function verifyAccountName() {
        const normalizedName = data.name.trim();

        if (!normalizedName) {
            setAccountNameStatus('error');
            setAccountNameError('Informe o nome da conta para continuar.');
            return;
        }

        setData('name', normalizedName);
        setAccountNameStatus('checking');
        setAccountNameError('');

        fetch(`/register/account-name?${new URLSearchParams({ name: normalizedName })}`, {
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
        })
            .then(async (response) => {
                const payload = await response.json();

                if (!response.ok) {
                    throw payload;
                }

                setVerifiedAccountName(payload.name);
                setAccountNameStatus('available');
                setStep('details');
            })
            .catch((error) => {
                setStep('account');
                setVerifiedAccountName('');
                setAccountNameStatus(error?.pending ? 'pending' : 'error');
                setAccountNameError(
                    error?.message || error?.errors?.name?.[0] || 'Este nome de conta não está disponível.'
                );
            });
    }

    function resendSetupLink() {
        setResendStatus('sending');
        setResendMessage('');

        fetch('/register/setup-link', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
            },
            body: JSON.stringify({
                name: data.name.trim(),
                email: resendEmail.trim(),
            }),
        })
            .then(async (response) => {
                const payload = await response.json();

                if (!response.ok) {
                    throw payload;
                }

                setResendStatus('sent');
                setResendMessage(payload.message);
            })
            .catch((error) => {
                setResendStatus('error');
                setResendMessage(
                    error?.errors?.email?.[0]
                    || error?.errors?.name?.[0]
                    || 'Não foi possível solicitar um novo link agora.'
                );
            });
    }

    function correctRegistrationEmail() {
        setCorrectionStatus('sending');
        setCorrectionMessage('');

        fetch('/register/email', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
            },
            body: JSON.stringify({
                email: correctionEmail.trim(),
            }),
        })
            .then(async (response) => {
                const payload = await response.json();

                if (!response.ok) {
                    throw payload;
                }

                setResendEmail(payload.email);
                setCorrectionEmail('');
                setCorrectionStatus('sent');
                setCorrectionMessage(payload.message);
            })
            .catch((error) => {
                setCorrectionStatus('error');
                setCorrectionMessage(
                    error?.errors?.email?.[0]
                    || 'Não foi possível atualizar o email agora.'
                );
            });
    }

    function submit(e) {
        e.preventDefault();

        if (step === 'account') {
            verifyAccountName();
            return;
        }

        post('/register');
    }

    if (registrationEmail) {
        const displayedRegistrationEmail = resendEmail || registrationEmail;

        return (
            <AuthLayout
                eyebrow="Verifique seu email"
                title="Defina sua senha para continuar"
                description="Sua conta foi iniciada. O acesso fica bloqueado até a senha ser definida pelo link enviado."
                footer={(
                    <p className="text-center text-sm text-muted-foreground">
                        Já definiu sua senha?{' '}
                        <Link href="/login" className="font-medium text-primary underline underline-offset-4 hover:text-primary/80">
                            Entrar
                        </Link>
                    </p>
                )}
            >
                <div className="flex flex-col gap-5">
                    <div className="rounded-lg border bg-primary/5 p-4">
                        <div className="flex items-start gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <MailCheckIcon className="size-5" aria-hidden="true" />
                            </div>
                            <div>
                                <p className="font-medium">Enviamos um link para definir sua senha.</p>
                                <p className="mt-1 text-sm text-muted-foreground">{displayedRegistrationEmail}</p>
                            </div>
                        </div>
                    </div>

                    <Field>
                        <FieldLabel htmlFor="resend_email">Reenviar link</FieldLabel>
                        <Input
                            id="resend_email"
                            type="email"
                            value={resendEmail}
                            onChange={(e) => setResendEmail(e.target.value)}
                            autoComplete="email"
                        />
                        <FieldDescription>Use o mesmo email informado no cadastro.</FieldDescription>
                    </Field>

                    {canCorrectRegistrationEmail && (
                        <div className="grid gap-3 rounded-lg border bg-muted/30 p-3">
                            <Field>
                                <FieldLabel htmlFor="correction_email">Informei o email errado</FieldLabel>
                                <Input
                                    id="correction_email"
                                    type="email"
                                    value={correctionEmail}
                                    onChange={(e) => setCorrectionEmail(e.target.value)}
                                    autoComplete="email"
                                    placeholder="email-correto@example.com"
                                />
                                <FieldDescription>Disponível somente nesta sessão de cadastro.</FieldDescription>
                            </Field>
                            {correctionMessage && (
                                <p className={correctionStatus === 'error' ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
                                    {correctionMessage}
                                </p>
                            )}
                            <Button
                                type="button"
                                variant="outline"
                                disabled={correctionStatus === 'sending'}
                                onClick={correctRegistrationEmail}
                            >
                                {correctionStatus === 'sending' ? 'Atualizando...' : 'Atualizar email e reenviar link'}
                            </Button>
                        </div>
                    )}

                    {resendMessage && (
                        <p className={resendStatus === 'error' ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
                            {resendMessage}
                        </p>
                    )}

                    <Button
                        type="button"
                        className="w-full"
                        disabled={resendStatus === 'sending'}
                        onClick={resendSetupLink}
                    >
                        {resendStatus === 'sending' ? 'Enviando...' : 'Reenviar link'}
                    </Button>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            eyebrow="Nova conta"
            title="Crie seu perfil no espaço de trabalho"
            description="Primeiro reserve o nome da conta; depois informe seus dados para receber o link de definição de senha."
            footer={(
                <p className="text-center text-sm text-muted-foreground">
                    Já tem uma conta?{' '}
                    <Link href="/login" className="font-medium text-primary underline underline-offset-4 hover:text-primary/80">
                        Entrar
                    </Link>
                </p>
            )}
        >
            <form onSubmit={submit} className="flex flex-col gap-5">
                <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                    <div className={step === 'account' ? 'text-primary' : 'text-muted-foreground'}>
                        1. Nome da conta
                    </div>
                    <div className={step === 'details' ? 'text-primary' : 'text-muted-foreground'}>
                        2. Dados pessoais
                    </div>
                </div>

                <FieldGroup>
                    <Field data-invalid={(accountNameError || errors.name) ? true : undefined}>
                        <FieldLabel htmlFor="name">Nome da conta</FieldLabel>
                        <Input
                            id="name"
                            value={data.name}
                            onChange={(e) => updateAccountName(e.target.value)}
                            autoComplete="username"
                            placeholder="jane.admin"
                            aria-invalid={(accountNameError || errors.name) ? true : undefined}
                            readOnly={step === 'details'}
                        />
                        {step === 'details' ? (
                            <FieldDescription className="flex items-center gap-1 text-primary">
                                <CheckCircle2Icon className="size-3.5" aria-hidden="true" />
                                Nome de conta disponível.
                            </FieldDescription>
                        ) : (
                            <FieldDescription>Usado para login e localização da conta.</FieldDescription>
                        )}
                        <FieldError errors={accountNameFieldErrors()} />
                    </Field>

                    {accountNameStatus === 'pending' && (
                        <div className="grid gap-3 rounded-lg border bg-muted/30 p-3">
                            <Field>
                                <FieldLabel htmlFor="pending_email">Email usado no cadastro</FieldLabel>
                                <Input
                                    id="pending_email"
                                    type="email"
                                    value={resendEmail}
                                    onChange={(e) => setResendEmail(e.target.value)}
                                    autoComplete="email"
                                    placeholder="voce@example.com"
                                />
                                <FieldDescription>Se esta conta for sua, enviaremos um novo link para definir a senha.</FieldDescription>
                            </Field>
                            {resendMessage && (
                                <p className={resendStatus === 'error' ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
                                    {resendMessage}
                                </p>
                            )}
                            <Button
                                type="button"
                                variant="outline"
                                disabled={resendStatus === 'sending'}
                                onClick={resendSetupLink}
                            >
                                {resendStatus === 'sending' ? 'Enviando...' : 'Reenviar link de definição de senha'}
                            </Button>
                        </div>
                    )}

                    {step === 'details' && (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full"
                                onClick={() => {
                                    setStep('account');
                                    setAccountNameStatus('idle');
                                }}
                            >
                                Alterar nome da conta
                            </Button>

                            <div className="grid gap-5">
                                <Field data-invalid={errors.display_name ? true : undefined}>
                                    <FieldLabel htmlFor="display_name">Nome completo</FieldLabel>
                                    <Input
                                        id="display_name"
                                        value={data.display_name}
                                        onChange={(e) => setData('display_name', e.target.value)}
                                        autoComplete="name"
                                        placeholder="João Admin"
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
                                        autoComplete="email"
                                        placeholder="jane@example.com"
                                        aria-invalid={errors.email ? true : undefined}
                                    />
                                    <FieldError errors={errors.email ? [{ message: errors.email }] : undefined} />
                                </Field>
                            </div>
                        </>
                    )}
                </FieldGroup>
                <Button
                    type="submit"
                    className="w-full"
                    disabled={processing || accountNameStatus === 'checking'}
                >
                    {step === 'account'
                        ? accountNameStatus === 'checking' ? 'Verificando...' : 'Continuar'
                        : processing ? 'Enviando link...' : 'Enviar link para definir senha'}
                </Button>
            </form>
        </AuthLayout>
    );
}
