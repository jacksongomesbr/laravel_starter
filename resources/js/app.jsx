import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { createInertiaApp, router } from '@inertiajs/react';
import { toast, Toaster } from 'sonner';

import { applyStoredTheme } from '@/hooks/use-theme';

applyStoredTheme();

function showFlashToast(flash) {
    if (flash?.success) {
        toast.success(flash.success);
    }

    if (flash?.error) {
        toast.error(flash.error);
    }
}

function FlashToasts({ initialFlash }) {
    useEffect(() => {
        showFlashToast(initialFlash);

        return router.on('success', (event) => {
            showFlashToast(event.detail.page.props.flash);
        });
    }, []);

    return <Toaster position="bottom-right" richColors />;
}

createInertiaApp({
    resolve: (name) => {
        const pages = import.meta.glob('./Pages/**/*.jsx', { eager: true });
        const page = pages[`./Pages/${name}.jsx`];
        page.default.layout = page.default.layout || ((p) => p);
        return page;
    },
    setup({ el, App, props }) {
        createRoot(el).render(
            <>
                <App {...props} />
                <FlashToasts initialFlash={props.initialPage.props.flash} />
            </>
        );
    },
});
