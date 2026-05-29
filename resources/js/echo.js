import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

window.Pusher = Pusher;

let echo = null;

try {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    const pusherKey = import.meta.env.VITE_PUSHER_APP_KEY
        || document.querySelector('meta[name="pusher-app-key"]')?.getAttribute('content');
    const pusherHost = import.meta.env.VITE_PUSHER_HOST
        || document.querySelector('meta[name="pusher-host"]')?.getAttribute('content')
        || window.location.hostname;
    const pusherPort = import.meta.env.VITE_PUSHER_PORT
        || document.querySelector('meta[name="pusher-port"]')?.getAttribute('content')
        || 6001;
    const pusherScheme = import.meta.env.VITE_PUSHER_SCHEME
        || document.querySelector('meta[name="pusher-scheme"]')?.getAttribute('content')
        || 'http';
    const pusherCluster = import.meta.env.VITE_PUSHER_APP_CLUSTER
        || document.querySelector('meta[name="pusher-cluster"]')?.getAttribute('content')
        || 'mt1';

    echo = new Echo({
        broadcaster: 'pusher',
        key: pusherKey,
        cluster: pusherCluster,
        wsHost: pusherHost,
        wsPort: pusherPort,
        wssPort: pusherPort,
        forceTLS: pusherScheme === 'https',
        enabledTransports: ['ws', 'wss'],
        auth: {
            headers: {
                'X-CSRF-TOKEN': csrfToken,
                'X-Requested-With': 'XMLHttpRequest',
            },
        },
        channelAuthorization: {
            endpoint: '/broadcasting/auth',
            transport: 'ajax',
            headers: {
                'X-CSRF-TOKEN': csrfToken,
                'X-Requested-With': 'XMLHttpRequest',
            },
        },
    });
} catch (error) {
    console.warn('Echo is not available.', error);
    // Echo not available (e.g., VITE_PUSHER_APP_KEY not set during build)
}

export default echo;
