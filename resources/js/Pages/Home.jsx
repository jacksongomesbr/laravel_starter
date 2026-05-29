import { Link, usePage } from '@inertiajs/react';
import { BellIcon, FileDownIcon, ShieldCheckIcon, SparklesIcon, UserCogIcon, UsersIcon } from 'lucide-react';

import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

function ActionCard({ title, description, icon: Icon, href, cta }) {
    return (
        <Card className="transition-all hover:-translate-y-0.5 hover:shadow-md">
            <CardHeader>
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <CardTitle>{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
                    </div>
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="size-4" />
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Button variant="outline" size="sm" nativeButton={false} render={<Link href={href} />}>
                    {cta}
                </Button>
            </CardContent>
        </Card>
    );
}

export default function Home() {
    const { auth, app } = usePage().props;
    const user = auth.user;
    const displayName = user?.user_profile?.display_name ?? user?.name ?? 'você';

    return (
        <div className="flex flex-col gap-6">
            <section className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
                <div className="absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(circle_at_center,var(--primary)_0,transparent_60%)] opacity-10 lg:block" />
                <div className="relative max-w-3xl">
                    <Badge variant="secondary" className="mb-4">
                        <SparklesIcon data-icon="inline-start" />
                        Espaço {app.name}
                    </Badge>
                    <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                        Boas-vindas, {displayName}.
                    </h1>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                        Gerencie usuários, acompanhe notificações e mantenha as operações de contas fluindo sem sair do painel.
                    </p>
                    <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                        {user?.is_admin && (
                            <Button nativeButton={false} render={<Link href="/users" />}>
                                <UsersIcon data-icon="inline-start" />
                                Gerenciar usuários
                            </Button>
                        )}
                        <Button variant="outline" nativeButton={false} render={<Link href="/notifications" />}>
                            <BellIcon data-icon="inline-start" />
                            Ver notificações
                        </Button>
                    </div>
                </div>
            </section>

            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {user?.is_admin && (
                    <>
                        <ActionCard
                            title="Diretório de usuários"
                            description="Crie, edite e remova contas em uma única área administrativa."
                            icon={UserCogIcon}
                            href="/users"
                            cta="Abrir usuários"
                        />
                        <ActionCard
                            title="Exportações CSV"
                            description="Solicite exportações de dados de usuários e acompanhe a entrega pela página de Usuários."
                            icon={FileDownIcon}
                            href="/users"
                            cta="Iniciar exportação"
                        />
                    </>
                )}
                <ActionCard
                    title="Notificações"
                    description="Revise atualizações do sistema, atividades de usuários e eventos de entrega de exportação."
                    icon={BellIcon}
                    href="/notifications"
                    cta="Ver caixa de entrada"
                />
                <ActionCard
                    title="Segurança do perfil"
                    description="Mantenha seus dados de perfil e senha atualizados."
                    icon={ShieldCheckIcon}
                    href="/profile"
                    cta="Editar perfil"
                />
            </section>
        </div>
    );
}

Home.layout = (page) => <AuthenticatedLayout>{page}</AuthenticatedLayout>;
