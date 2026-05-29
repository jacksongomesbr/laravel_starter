import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { KeyRoundIcon, SaveIcon, ShieldCheckIcon, UserRoundIcon } from 'lucide-react';

import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

const profileSectionNavItems = [
    { id: 'dados-pessoais', label: 'Dados pessoais' },
    { id: 'seguranca-da-conta', label: 'Segurança da conta' },
];

function profileSectionLinkClass(isActive) {
    const baseClass = 'rounded-md px-3 py-2 font-medium transition';

    if (isActive) {
        return `${baseClass} border border-primary/20 bg-primary/5 text-primary`;
    }

    return `${baseClass} text-muted-foreground hover:bg-muted hover:text-foreground`;
}

function ProfileSectionNav() {
    const [activeSection, setActiveSection] = useState(profileSectionNavItems[0].id);

    useEffect(() => {
        function getSectionFromHash() {
            const hash = window.location.hash.replace('#', '');

            return profileSectionNavItems.find((item) => item.id === hash)?.id;
        }

        function getSectionFromViewport() {
            const viewportAnchor = window.innerHeight * 0.55;
            let currentSection = profileSectionNavItems[0].id;

            for (const item of profileSectionNavItems) {
                const element = document.getElementById(item.id);

                if (!element) {
                    continue;
                }

                const rect = element.getBoundingClientRect();

                if (rect.top <= viewportAnchor && rect.bottom >= viewportAnchor) {
                    return item.id;
                }

                if (rect.top < viewportAnchor) {
                    currentSection = item.id;
                }
            }

            return currentSection;
        }

        let frame = null;

        function syncActiveSection() {
            setActiveSection(getSectionFromViewport());
        }

        function queueSync() {
            if (frame) {
                window.cancelAnimationFrame(frame);
            }

            frame = window.requestAnimationFrame(syncActiveSection);
        }

        function syncHashTarget() {
            const sectionFromHash = getSectionFromHash();

            if (sectionFromHash) {
                setActiveSection(sectionFromHash);
                window.setTimeout(() => {
                    document.getElementById(sectionFromHash)?.scrollIntoView();
                    queueSync();
                }, 0);
                return;
            }

            queueSync();
        }

        syncHashTarget();
        window.addEventListener('hashchange', syncHashTarget);
        window.addEventListener('scroll', queueSync, { passive: true });
        window.addEventListener('resize', queueSync);

        return () => {
            if (frame) {
                window.cancelAnimationFrame(frame);
            }

            window.removeEventListener('hashchange', syncHashTarget);
            window.removeEventListener('scroll', queueSync);
            window.removeEventListener('resize', queueSync);
        };
    }, []);

    return (
        <nav aria-label="Seções do perfil" className="flex flex-col gap-2 text-sm">
            {profileSectionNavItems.map((item) => {
                const isActive = activeSection === item.id;

                return (
                    <a
                        key={item.id}
                        href={`#${item.id}`}
                        aria-current={isActive ? 'location' : undefined}
                        className={profileSectionLinkClass(isActive)}
                        onClick={() => setActiveSection(item.id)}
                    >
                        {item.label}
                    </a>
                );
            })}
        </nav>
    );
}

function ProfileForm({ profile }) {
    const { data, setData, patch, processing, errors } = useForm({
        display_name: profile?.display_name ?? '',
        identification_document: profile?.identification_document ?? '',
        phone_number: profile?.phone_number ?? '',
        avatar_url: profile?.avatar_url ?? '',
    });

    return (
        <Card className="shadow-sm">
            <CardHeader className="border-b pb-4">
                <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <UserRoundIcon className="size-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <CardTitle id="dados-pessoais-title">Dados pessoais</CardTitle>
                        <CardDescription>Atualize as informações exibidas no seu perfil operacional.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        patch('/profile');
                    }}
                    className="flex flex-col gap-5"
                >
                    <FieldGroup className="grid gap-5 xl:grid-cols-2">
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
                        <Field data-invalid={errors.identification_document ? true : undefined}>
                            <FieldLabel htmlFor="identification_document">Documento de identificação</FieldLabel>
                            <Input
                                id="identification_document"
                                value={data.identification_document}
                                onChange={(e) => setData('identification_document', e.target.value)}
                                aria-invalid={errors.identification_document ? true : undefined}
                            />
                            <FieldDescription>Use o documento de referência da conta.</FieldDescription>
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
                            <FieldDescription>Inclua DDD e número para contato administrativo.</FieldDescription>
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
                            <FieldDescription>Informe um link público para a imagem do perfil.</FieldDescription>
                            <FieldError errors={errors.avatar_url ? [{ message: errors.avatar_url }] : undefined} />
                        </Field>
                    </FieldGroup>
                    <div className="flex justify-end border-t pt-4">
                        <Button type="submit" disabled={processing} className="min-h-11 gap-2">
                            <SaveIcon className="size-4" aria-hidden="true" />
                            Salvar alterações
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

function PasswordForm() {
    const { data, setData, patch, processing, errors, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    function submit(e) {
        e.preventDefault();
        patch('/profile/password', { onSuccess: () => reset() });
    }

    return (
        <Card className="shadow-sm">
            <CardHeader className="border-b pb-4">
                <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-200">
                        <KeyRoundIcon className="size-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <CardTitle id="seguranca-da-conta-title">Segurança da conta</CardTitle>
                        <CardDescription>Altere sua senha mantendo a sessão protegida.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <FieldGroup>
                        <Field data-invalid={errors.current_password ? true : undefined}>
                            <FieldLabel htmlFor="current_password">Senha atual</FieldLabel>
                            <Input
                                id="current_password"
                                type="password"
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                autoComplete="current-password"
                                aria-invalid={errors.current_password ? true : undefined}
                            />
                            <FieldError errors={errors.current_password ? [{ message: errors.current_password }] : undefined} />
                        </Field>
                        <Field data-invalid={errors.password ? true : undefined}>
                            <FieldLabel htmlFor="password">Nova senha</FieldLabel>
                            <Input
                                id="password"
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                autoComplete="new-password"
                                aria-invalid={errors.password ? true : undefined}
                            />
                            <FieldDescription>Use pelo menos 8 caracteres.</FieldDescription>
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
                    <div className="flex justify-end border-t pt-4">
                        <Button type="submit" disabled={processing} variant="secondary" className="min-h-11 gap-2">
                            <ShieldCheckIcon className="size-4" aria-hidden="true" />
                            Alterar senha
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

export default function Edit({ profile }) {
    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
            <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div className="max-w-2xl">
                    <p className="mb-3 w-fit rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                        Configurações da conta
                    </p>
                    <h1 className="text-3xl font-semibold tracking-tight">Perfil</h1>
                    <p className="mt-2 text-base leading-7 text-muted-foreground">
                        Mantenha seus dados de contato e credenciais atualizados para o uso diário da plataforma.
                    </p>
                </div>
            </header>

            <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
                <aside className="lg:sticky lg:top-24 lg:self-start">
                    <ProfileSectionNav />
                    <p className="mt-4 text-sm leading-6 text-muted-foreground">
                        As alterações são aplicadas imediatamente depois de salvar.
                    </p>
                </aside>

                <div className="flex min-w-0 flex-col gap-6">
                    <section id="dados-pessoais" aria-labelledby="dados-pessoais-title" className="scroll-mt-28">
                        <ProfileForm profile={profile} />
                    </section>
                    <section id="seguranca-da-conta" aria-labelledby="seguranca-da-conta-title" className="scroll-mt-28">
                        <PasswordForm />
                    </section>
                </div>
            </div>
        </div>
    );
}

Edit.layout = (page) => <AuthenticatedLayout>{page}</AuthenticatedLayout>;
