# Laravel Starter

Docker-backed Laravel/Inertia starter application with authentication, user management, profile editing, real-time notifications, queued user CSV exports, and previewed async user CSV imports.

This is no longer the stock Laravel skeleton. Treat it as an early-stage application starter with working Docker services and several known hardening items still open.

## Features

- Laravel 13 app using Inertia and React 19.
- Account-name-based login where `users.name` stores the login identifier.
- Two-step self-registration with account-name availability check before revealing the full form.
- Password setup link flow: self-registered accounts receive a one-time setup link via email and remain in pending state until password is set.
- Admins can resend setup links and correct pending registration emails.
- Login, logout, profile editing, and password changes.
- Admin-only user management with `UserProfile` data, read-only user observation page, account enable/disable state, timestamps, pending setup state, setup-link resend, and admin password change on user edit.
- Role-aware notification system: admin notifications for new user registrations, imports, and export completion/failure; non-admin users see a filtered subset.
- Laravel database notifications plus broadcast delivery through Echo/Pusher protocol and soketi.
- Queued users CSV export with UTF-8 BOM, authenticated owner-only download links, expiry metadata, notifications, and UI tracking.
- Previewed async users CSV import with account/profile fields, row-level validation, confirmation step, chunked transactional processing, and completion/failure notifications.
- pt-BR translations for auth, validation, pagination, and password copy.
- Frontend date display normalized to the user's browser timezone via `resources/js/lib/datetime.js`.
- Authenticated app shell uses a clipped inset layout with a sticky header and internal content scrolling.
- Docker development stack with PostgreSQL, Redis, Mailpit, RabbitMQ, RustFS, soketi, nginx, PHP-FPM, scheduler, and Horizon.

## Current Status

As of May 2026, the app is usable for local development but not production-hardened.

- Passing: Laravel Pint, `npm run build`, and `composer test`.
- Security advisories: `composer audit` reports 2 unpatched Symfony CVEs (CVE-2026-45305, CVE-2026-45133); `npm audit` reports 3 moderate vulnerabilities (ws/engine.io-client).
- CI only updates `CHANGELOG.md` on tag push. It does not yet run tests, Pint, frontend build, typecheck, or audits.
- Known export risk: export finalization currently skips missing chunk files instead of failing loudly.
- Docker production startup now requires a supplied `APP_KEY`; local/test environments can still generate one automatically.
- Frontend bundle is currently large: the main Vite chunk is about 744 kB minified.

## Requirements

- Docker with Docker Compose v2.

No host PHP, Composer, or Node is required. All commands run inside containers.

## Quick Start

```bash
./bin/docker-setup
./bin/docker-dev
```

Open the app at `http://localhost`.

Default seeded admin account:

```text
Login: test@example.com
Password: password
```

The dev compose file runs migrations and seeders automatically through the container entrypoint.

If port 80 is already in use, set `APP_PORT` before starting:

```bash
APP_PORT=8080 ./bin/docker-dev
```

## Daily Commands

Commands that use `docker compose exec app` require services to already be running (`./bin/docker-dev` or `docker compose up -d --wait`). Commands that use `docker compose run --rm` start a temporary container and work without running services.

| Command | Purpose |
| --- | --- |
| `./bin/docker-setup` | First-time setup: build image, install deps, build assets, start services |
| `./bin/docker-dev` | Start all services and the Vite dev server; Ctrl-C stops everything |
| `docker compose up -d --wait` | Start services in the background (no Vite) |
| `docker compose down` | Stop all services |
| `docker compose exec app composer install` | Install/update PHP dependencies |
| `docker compose exec app npm install` | Install/update JS dependencies |
| `docker compose exec app npm run build` | Build production frontend assets |
| `docker compose run --rm app php artisan migrate --force` | Run pending migrations (works without running services) |
| `./bin/docker-test` | Run PHPUnit in an isolated test stack |
| `docker compose exec app ./vendor/bin/pint` | Fix PHP formatting |
| `docker compose exec app ./vendor/bin/pint --test` | Check PHP formatting without writing |
| `docker compose exec app npm run typecheck` | Typecheck frontend |
| `docker compose exec app composer audit` | Check Composer security advisories |
| `docker compose run --rm --no-deps app npm audit --audit-level=moderate` | Check npm security advisories |
| `docker compose exec app php artisan tinker` | Laravel REPL |
| `./bin/docker-shell` | Open an interactive shell inside the app container |

These commands require no host dependencies beyond Docker. If you also have Composer installed on the host, the following shortcuts map to the canonical commands above:

| Shortcut | Equivalent |
| --- | --- |
| `composer setup` | `./bin/docker-setup` |
| `composer dev` | `./bin/docker-dev` |
| `composer test` | `./bin/docker-test` |
| `composer docker-migrate` | `docker compose run --rm app php artisan migrate --force` |
| `VERSION=v1.0.0 composer release` | `./bin/docker-changelog` + pint + tests |

## Local Services

| Service | Default URL/Port | Notes |
| --- | --- | --- |
| App | `http://localhost` | Controlled by `APP_PORT`, defaults to port 80 |
| Vite | `http://localhost:5173` | Controlled by `VITE_PORT` |
| PostgreSQL | `localhost:5432` | Dev DB: `laravel`; test DB: `testing` |
| Redis | `localhost:6379` | Used for queue/cache where configured |
| Mailpit | `http://localhost:8025` | Captures local email |
| soketi | `localhost:6001` | Pusher-compatible WebSocket server |
| soketi metrics | `localhost:9601` | Dev metrics endpoint |
| RabbitMQ UI | `http://localhost:15672` | Exposed for local inspection; configure real credentials before use |
| RustFS API | `http://localhost:9000` | S3-compatible local storage service |
| RustFS Console | `http://localhost:9001` | Default compose credentials are `sail` / `password` |

See `.env.docker` for the effective Docker development environment. It is documentation only; do not use it as your real `.env`.

## Project Map

| Area | Path |
| --- | --- |
| Web routes | `routes/web.php` |
| Auth controllers | `app/Http/Controllers/Auth/` |
| User/admin/profile controllers | `app/Http/Controllers/` |
| Form requests | `app/Http/Requests/` |
| Eloquent models | `app/Models/` |
| Service classes | `app/Services/` |
| Queued export jobs | `app/Jobs/` |
| Mailables | `app/Mail/` |
| Notifications | `app/Notifications/` |
| React/Inertia entry | `resources/js/app.jsx` |
| Pages | `resources/js/Pages/` |
| Shared UI components | `resources/js/components/` |
| Shared TypeScript types | `resources/js/types/` |
| Utility libraries | `resources/js/lib/` |
| Mail templates | `resources/views/mail/` |
| Tailwind/shadcn styling | `resources/css/app.css` |
| Translations | `lang/` |
| Docker entrypoint/config | `docker/`, `Dockerfile`, `compose*.yaml` |
| Tests | `tests/` |

## Testing

```bash
./bin/docker-test
```

This starts an isolated Docker Compose project with its own PostgreSQL service, runs PHPUnit, then tears down the containers and volumes. Do not run tests inside the long-running dev container with `docker compose exec app php artisan test` — that process uses the development database.

Current coverage is narrow. See `AGENTS.md` for what is covered and what still needs tests.

## Frontend

- Vite 8 with `@vitejs/plugin-react`.
- Tailwind CSS v4 with `@tailwindcss/vite`.
- shadcn/Base UI components under `resources/js/components/ui`.
- Echo/Pusher client setup in `resources/js/echo.js`.
- Main CSS imports Tailwind, shadcn styles, `tw-animate-css`, and Geist variable font.
- `@` resolves to `resources/js`.

Only `build`, `dev`, and `typecheck` npm scripts exist right now.

## Production Notes

`compose.prod.yaml` is a starting point, not a hardened deployment recipe.

Before production use:

- Provide a stable `APP_KEY`; production containers fail fast if it is missing.
- Replace default database, Redis, Pusher/soketi, RabbitMQ, RustFS, and app credentials.
- Set the real `APP_URL` and trusted proxy/domain configuration.
- Decide how migrations and seeders are run. Production compose defaults `RUN_MIGRATIONS=false` and `RUN_SEEDERS=false`.
- Ensure persistent storage and backups for PostgreSQL and `storage/`.
- Run the queue worker/Horizon process intentionally and monitor it.
- Add CI checks for tests, Pint, frontend build, typecheck, and security audits.

## Release Flow

```bash
VERSION=v1.0.0 composer release
git tag v1.0.0
git push --tags
```

`composer release` runs `bin/docker-changelog` inside the dev container, then Pint, then the test suite. Run it with the dev container up.

The existing GitHub Actions workflow listens for `v*` tags and commits an updated `CHANGELOG.md` back to `main`.

## Contributing

Keep changes small and verified:

- Follow the conventions in `AGENTS.md`.
- Add or update tests with behavior changes.
- Run Pint before committing PHP changes.
- Run `docker compose exec app npm run build` for frontend changes.
- Do not commit `.env`, generated storage files, or local IDE files.

## License

MIT.
