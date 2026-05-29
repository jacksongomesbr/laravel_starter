import type { SharedPageProps } from './index';

declare module '@inertiajs/core' {
    // Augment the page props record so usePage().props is typed.
    // We intersect with the existing index signature rather than extending PageProps
    // to avoid circular type references.
    interface PageProps extends Record<string, unknown>, SharedPageProps {}
}
