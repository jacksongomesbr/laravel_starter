<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        <meta name="pusher-app-key" content="{{ config('broadcasting.connections.pusher.key') }}">
        <meta name="pusher-host" content="{{ config('broadcasting.connections.pusher.options.client_host') ?: request()->getHost() }}">
        <meta name="pusher-port" content="{{ config('broadcasting.connections.pusher.options.client_port') ?: config('broadcasting.connections.pusher.options.port', 6001) }}">
        <meta name="pusher-scheme" content="{{ config('broadcasting.connections.pusher.options.client_scheme') ?: config('broadcasting.connections.pusher.options.scheme', 'http') }}">
        <meta name="pusher-cluster" content="{{ config('broadcasting.connections.pusher.options.client_cluster', 'mt1') }}">

        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        @fonts

        <script>
            (function() {
                var theme = localStorage.getItem('theme') || 'system';
                var dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                if (dark) document.documentElement.classList.add('dark');
            })();
        </script>

        @if (file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
            @vite(['resources/css/app.css', 'resources/js/app.jsx'])
        @endif
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
