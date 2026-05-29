import { CheckCircle2Icon, RadioTowerIcon, ShieldCheckIcon } from 'lucide-react';

const highlights = [
    {
        icon: ShieldCheckIcon,
        title: 'Acesso com perfil administrativo',
        description: 'A gestão de usuários fica protegida por rotas autorizadas.',
    },
    {
        icon: RadioTowerIcon,
        title: 'Operações em tempo real',
        description: 'Notificações e atualizações de exportação chegam em tempo real.',
    },
    {
        icon: CheckCircle2Icon,
        title: 'Fluxos em fila',
        description: 'Exportações CSV demoradas continuam em segundo plano.',
    },
];

export default function AuthLayout({ eyebrow, title, description, children, footer }) {
    return (
        <main className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_0.95fr]">
            <section className="relative hidden overflow-hidden border-r bg-foreground p-10 text-background lg:flex lg:flex-col lg:justify-between">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,oklch(0.87_0_0/.28),transparent_28rem),radial-gradient(circle_at_82%_72%,oklch(0.72_0_0/.18),transparent_24rem)]" />
                <div className="absolute inset-x-10 top-24 h-px bg-background/20" />
                <div className="relative">
                    <div className="mb-16 inline-flex rounded-full border border-background/20 px-3 py-1 text-xs font-medium text-background/70">
                        Laravel Starter
                    </div>
                    <h1 className="max-w-xl text-5xl font-semibold tracking-tight">
                        Uma área operacional compacta para usuários, exportações e notificações.
                    </h1>
                    <p className="mt-5 max-w-lg text-base leading-7 text-background/70">
                        Criado para iteração local com serviços Docker, retorno em tempo real e fluxos administrativos práticos.
                    </p>
                </div>
                <div className="relative grid gap-3">
                    {highlights.map(({ icon: Icon, title: itemTitle, description: itemDescription }) => (
                        <div key={itemTitle} className="flex gap-3 rounded-2xl border border-background/10 bg-background/10 p-4 backdrop-blur">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-foreground">
                                <Icon className="size-4" />
                            </div>
                            <div>
                                <p className="font-medium">{itemTitle}</p>
                                <p className="mt-1 text-sm leading-5 text-background/65">{itemDescription}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="flex min-h-screen items-center justify-center p-4 sm:p-8">
                <div className="w-full max-w-md">
                    <div className="mb-6 lg:hidden">
                        <div className="mb-4 inline-flex rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">
                            Laravel Starter
                        </div>
                        <h1 className="text-3xl font-semibold tracking-tight">Área operacional</h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Usuários, notificações e exportações em um só espaço.
                        </p>
                    </div>
                    <div className="rounded-3xl border bg-card p-5 shadow-sm sm:p-6">
                        <div className="mb-6">
                            <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
                                {eyebrow}
                            </p>
                            <h2 className="mt-2 text-2xl font-semibold tracking-tight">{title}</h2>
                            <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
                        </div>
                        {children}
                        {footer && (
                            <div className="mt-6 border-t pt-5">
                                {footer}
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </main>
    );
}
