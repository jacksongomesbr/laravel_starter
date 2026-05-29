# Architecture Diagram

This diagram reflects the current Docker-backed Laravel/Inertia starter app: a Laravel 13 application serving Inertia React pages, backed by PostgreSQL, Redis/Horizon, soketi broadcasting, Mailpit, and supporting local services.

```mermaid
flowchart LR
    browser["Browser<br/>Inertia React UI"]
    vite["Vite dev server<br/>localhost:5173"]
    echo["Laravel Echo / Pusher client"]

    subgraph appContainer["Docker app container: laravel_app"]
        nginx["nginx<br/>HTTP entrypoint"]
        fpm["PHP-FPM<br/>Laravel runtime"]
        scheduler["Laravel scheduler"]
        horizon["Laravel Horizon<br/>queue workers"]

        subgraph laravel["Laravel application"]
            routes["routes/web.php<br/>routes/channels.php"]
            controllers["Controllers<br/>Auth, Home, Profile,<br/>Users, Notifications,<br/>User exports"]
            inertia["Inertia responses"]
            react["React pages/layouts<br/>resources/js"]
            models["Eloquent models<br/>User, UserProfile,<br/>UserExport, notifications"]
            jobs["Queued jobs<br/>GenerateUserExportChunk<br/>FinalizeUserExport<br/>MarkUserExportFailed"]
            notices["Notifications<br/>NewUserRegistered<br/>UserExportCompleted<br/>UserExportFailed<br/>UserImportCompleted<br/>UserImportFailed"]
            mail["Mailables<br/>UserExportReady<br/>PasswordSetupLink"]
            storage["Filesystem storage<br/>local disk by default"]
        end
    end

    subgraph dataServices["Data and messaging services"]
        pgsql["PostgreSQL<br/>dev: laravel<br/>test: testing"]
        redis["Redis<br/>queues / Horizon"]
        soketi["soketi<br/>Pusher-compatible websockets<br/>localhost:6001"]
        mailpit["Mailpit<br/>SMTP 1025 / UI 8025"]
    end

    subgraph supportServices["Available local support services"]
        rabbitmq["RabbitMQ<br/>available, not default queue"]
        rustfs["RustFS<br/>S3-compatible storage"]
    end

    browser -->|"HTTP"| nginx
    browser -->|"dev assets / HMR"| vite
    browser --> echo
    echo -->|"websocket subscriptions"| soketi

    nginx --> fpm
    fpm --> routes
    routes --> controllers
    controllers --> inertia
    inertia --> react
    react --> browser

    controllers --> models
    models --> pgsql
    controllers --> jobs
    jobs --> redis
    horizon -->|"consumes"| redis
    horizon --> jobs
    jobs --> models
    jobs --> storage

    controllers --> notices
    jobs --> notices
    notices -->|"database channel"| pgsql
    notices -->|"broadcast channel"| soketi
    notices --> mail
    mail -->|"SMTP"| mailpit
    mail --> storage

    scheduler --> fpm
    storage -.->|"optional S3 disk"| rustfs
    fpm -.->|"can be configured"| rabbitmq

    classDef client fill:#e8f4ff,stroke:#2563eb,color:#111827;
    classDef app fill:#ecfdf5,stroke:#059669,color:#111827;
    classDef service fill:#fff7ed,stroke:#ea580c,color:#111827;
    classDef optional fill:#f8fafc,stroke:#64748b,stroke-dasharray:5 5,color:#111827;

    class browser,vite,echo client;
    class nginx,fpm,scheduler,horizon,routes,controllers,inertia,react,models,jobs,notices,mail,storage app;
    class pgsql,redis,soketi,mailpit service;
    class rabbitmq,rustfs optional;
```

## Reading The Diagram

- The browser loads Inertia React pages through Laravel and may connect directly to Vite during development for assets and HMR.
- Laravel serves routes, invokes controllers, returns Inertia responses, and persists domain data through Eloquent models.
- User CSV exports run through Redis-backed Horizon jobs, write generated files to the configured filesystem, notify admins, and send the finished export through Mailpit in local development.
- Database notifications are stored in PostgreSQL, while live updates are broadcast through soketi using the Pusher protocol.
- RabbitMQ and RustFS are present in the local compose stack, but RabbitMQ is not the default Laravel queue and RustFS is only used if the filesystem disk is configured for S3-compatible storage.
