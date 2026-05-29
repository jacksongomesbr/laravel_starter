# AGENTS.md - AI-Assisted Laravel Development

This file is the operating guide for AI agents working in this repository. Keep it practical and current. If project behavior changes, update this file and `README.md` in the same change.

## TokenSave First

Before reading source files or scanning the codebase, use TokenSave MCP tools:

- Start with `tokensave_context` for broad task context.
- Use `tokensave_search`, `tokensave_callers`, `tokensave_callees`, `tokensave_impact`, `tokensave_node`, `tokensave_files`, and `tokensave_affected` before falling back to raw file reads.
- If built-in TokenSave tools cannot answer a structural question, query `.tokensave/tokensave.db` directly. Useful tables are `nodes`, `edges`, and `files`.
- Treat TokenSave as a fast map, not an absolute source of truth. Validate stale or ambiguous results against files before editing.
- Current TokenSave caveat: the index has previously included generated/cache files and classified all files as `Other`. If this blocks analysis, suggest opening an issue at `https://github.com/aovestdipaperino/tokensave` and remind the user to strip sensitive or proprietary code from the report.

## Session Protocol

1. Run `ghist status` at the start of every session.
2. Use TokenSave before source reads.
3. Check `git status --short` before editing so user changes are not overwritten.
4. For non-trivial work, find or create a ghist task, save the plan, and keep it updated.
5. Log important decisions with `ghist log "message"`.
6. Never close a ghist task without asking the user.

## Project Snapshot

This is a Laravel/Inertia/React starter app with Docker-backed services.

Implemented product areas:

- Auth: login, logout, two-step self-registration with account-name availability check, password setup link flow for pending accounts, pending registration email correction, and admin setup-link resend.
- Profile: edit profile and password.
- Admin users: CRUD with `UserProfile` data, read-only user observation page, `is_active` enable/disable state, user timestamps, admin password change, pending setup state visibility, setup-link resend, and `is_admin` authorization.
- Notifications: Laravel database notifications plus broadcast updates through Echo and soketi; role-aware type filters and summary metrics so non-admins never see privileged user/export/import events.
- User exports: queued users CSV export with UTF-8 BOM, authenticated owner-only download links, expiry metadata, broadcast/database notifications, and email notification through Mailpit in dev.
- User imports: admin-only CSV upload with preview/confirmation, `account_name` upsert behavior, row-level validation, chunked transactional processing, and broadcast/database completion/failure notifications (`UserImportCompleted`, `UserImportFailed`). New imported users receive random internal passwords and `password_setup_required=true`; never import plaintext passwords.
- Theme/UI: authenticated sidebar layout with clipped inset shell, sticky header, internal content scrolling, shadcn/Base UI components, dark/light theme toggle, Sonner toast flash feedback, and local timezone date formatting via `resources/js/lib/datetime.js`.
- i18n: pt-BR translations for auth, validation, pagination, and password copy.

Known health gaps:

- CI only updates `CHANGELOG.md` on tag push. It does not run tests, Pint, frontend build, typecheck, or audits.
- `composer audit` reports unpatched Symfony CVEs; run it to see current advisories.
- `npm audit` reports moderate vulnerabilities in `ws` / `engine.io-client`; run it to see current advisories.
- `FinalizeUserExport` skips missing part files instead of failing the export loudly.
- `UserExportController` currently loads all user IDs with `pluck('id')` before chunking.
- Docker entrypoint generates `APP_KEY` only outside production. Production containers fail fast when `APP_KEY` is missing.
- Main Vite app chunk is currently large, about 744 kB minified.

## Quick Reference

All commands run inside containers. No host PHP, Composer, or Node required.

| Command | What it does |
| --- | --- |
| `./bin/docker-setup` | First-time setup: build image, install deps, build assets, start services |
| `./bin/docker-dev` | Start all services and the Vite dev server; Ctrl-C stops everything |
| `docker compose up -d --wait` | Start services in the background (no Vite) |
| `docker compose down` | Stop all services |
| `docker compose exec app composer install` | Install/update PHP dependencies |
| `docker compose exec app npm install` | Install/update JS dependencies |
| `docker compose exec app npm run build` | Build production frontend assets |
| `docker compose run --rm app php artisan migrate --force` | Run pending migrations |
| `./bin/docker-test` | Run PHPUnit in an isolated test stack |
| `./bin/docker-changelog` | Insert a CHANGELOG section from git history (dev container must be up) |
| `docker compose exec app ./vendor/bin/pint` | Fix PHP style |
| `docker compose exec app ./vendor/bin/pint --test` | Check PHP style without writing |
| `docker compose exec app npm run typecheck` | Typecheck frontend |
| `docker compose exec app composer audit` | Check Composer security advisories |
| `docker compose run --rm --no-deps app npm audit --audit-level=moderate` | Check npm security advisories |
| `docker compose exec app php artisan tinker` | Laravel REPL |
| `./bin/docker-shell` | Open an interactive shell inside the app container |

If you have Composer on the host, these shortcuts are available:

| Shortcut | Equivalent |
| --- | --- |
| `composer setup` | `./bin/docker-setup` |
| `composer dev` | `./bin/docker-dev` |
| `composer test` | `./bin/docker-test` |
| `composer docker-migrate` | `docker compose run --rm app php artisan migrate --force` |
| `composer docker-changelog` | `./bin/docker-changelog` |
| `VERSION=v1.0.0 composer release` | `./bin/docker-changelog` + pint + tests |

## Stack

- PHP constraint: `^8.5` in `composer.json`.
- Docker runtime image: `php:8.5-fpm-alpine`.
- Host requirement: Docker with Docker Compose v2 only. No host PHP, Composer, or Node required.
- Laravel 13.7.
- Inertia Laravel 3.1 and React 19.
- PostgreSQL for dev/test through Docker.
- Redis for queues/cache where configured.
- Laravel Horizon is installed and supervised in Docker.
- Laravel Reverb is installed, but current broadcasting uses Pusher protocol with soketi.
- Tailwind CSS v4 via Vite 8 and `@tailwindcss/vite`.
- shadcn/Base UI components, lucide icons, Sonner toasts.
- PHPUnit 12, Laravel Pint, Laravel Pail.

## IDE Setup

Shared VS Code config lives in `.vscode/` (committed). Install the recommended extensions when prompted, or run **Extensions: Show Recommended Extensions** from the command palette.

### Xdebug

Xdebug defaults to **off**. Enable it by setting `XDEBUG_MODE` before starting services:

```sh
XDEBUG_MODE=debug ./bin/docker-dev          # step debugging
XDEBUG_MODE=coverage ./bin/docker-dev       # code coverage
XDEBUG_MODE=develop,debug ./bin/docker-dev  # both
```

**VS Code:** install the `xdebug.php-debug` extension (listed in `.vscode/extensions.json`), then start the **Listen for Xdebug** launch configuration from the Run panel before making a request. Path mappings are pre-configured in `.vscode/launch.json` (`/var/www/html` → workspace root).

**PhpStorm:** enable **Listen for PHP Debug Connections** (default port 9003) and add a path mapping from the project root to `/var/www/html` under **Settings → PHP → Servers**.

### Laravel IDE Helper

`laravel-ide-helper` is not currently installed. To add it for facade autocomplete and model type hints:

```sh
docker compose exec app composer require --dev barryvdh/laravel-ide-helper
docker compose exec app php artisan ide-helper:generate
docker compose exec app php artisan ide-helper:models --nowrite
```

Generated files (`_ide_helper.php`, `_ide_helper_models.php`) are gitignored. Re-run after adding packages or modifying models.

## Docker

Infrastructure runs through Docker Compose. All app commands run inside containers.

Development services in `compose.yaml`:

- `app`: nginx, PHP-FPM, Horizon, scheduler, app runtime.
- `pgsql`: PostgreSQL dev database and auto-created `testing` database.
- `redis`: queues/cache.
- `mailpit`: local email capture.
- `soketi`: Pusher-compatible WebSocket server.
- `rabbitmq`: available service, not currently the Laravel queue default.
- `rustfs`: S3-compatible local storage service.

Environment behavior:

- Docker dev uses `FORCE_ENV=true`, regenerates `.env` from compose variables, runs migrations, and runs seeders by default.
- Docker test uses `bin/docker-test` and `compose.test.yaml` to run an isolated Docker Compose project with its own PostgreSQL `testing` database, then removes test containers and volumes.
- Do not run tests with `docker compose exec app php artisan test` inside the long-running dev container; that inherits development database settings. Use `./bin/docker-test`.
- `.env.docker` documents effective dev defaults only. Do not use it as the real `.env`.
- `test@example.com` / `password` is the seeded local admin login.

Production caveats:

- `compose.prod.yaml` is a starting point, not a hardened deployment recipe.
- Supply a stable `APP_KEY`, real credentials, real `APP_URL`, persistent storage, backups, and explicit migration/queue operations.
- Production compose defaults `RUN_MIGRATIONS=false` and `RUN_SEEDERS=false`; enable them deliberately per deployment.

## Project Conventions

### PHP

- Use PHP 8.5+ features where they improve clarity.
- Use typed method signatures and typed properties when applicable.
- Prefer attributes over docblocks where Laravel supports them. Existing models use `#[Fillable]` and `#[Hidden]`.
- Use `casts()` methods instead of `$casts` properties for Eloquent casts.
- Use `HasFactory` with generic PHPDoc when adding factories.
- Keep controllers thin. Move reusable business logic to actions/services.
- Use form requests for validation.

### Models

- Place models in `app/Models/`.
- Name factories `<Model>Factory` in `database/factories/`.
- Keep one-to-one profile data in `UserProfile`; login identity currently lives in `users.name`.
- Preserve admin authorization semantics based on `users.is_admin` unless replacing the auth model deliberately.
- Preserve account availability semantics based on `users.is_active`; inactive users cannot log in.

### Controllers and Routes

- Extend `App\Http\Controllers\Controller`.
- Use invokable controllers for single-action endpoints.
- Use resource controllers only for actions that are implemented, or call `->except([...])`.
- Web routes live in `routes/web.php`.
- API routes should go in `routes/api.php` if added.
- Console routes live in `routes/console.php`.
- Prefer named routes.
- Admin user creation and new-user notifications should send admins to `users.show` first; use `users.edit` only when the admin explicitly chooses to edit.

### Migrations

- Store migrations in `database/migrations/`.
- Use timestamp-prefixed filenames.
- Development and tests use PostgreSQL. Prefer portable Eloquent/Query Builder APIs and avoid raw SQL unless justified.
- Add foreign key cascade behavior intentionally.

### Jobs, Mail, and Notifications

- Jobs live in `app/Jobs/`.
- Mailables live in `app/Mail/`.
- Notifications live in `app/Notifications/`.
- Export-related work currently uses queued jobs and Laravel batches.
- When changing exports, test both success and failure paths. Missing export chunks must not silently produce partial CSV files.
- Do not send generated CSV files as email attachments. Store the file and deliver it through authenticated, owner-only download routes with expiry metadata. Email should be a notification channel with a link.

## Frontend Conventions

- Entry point: `resources/js/app.jsx`.
- CSS entry: `resources/css/app.css`.
- Inertia pages: `resources/js/Pages/`.
- Layouts: `resources/js/Layouts/`.
- Shared components: `resources/js/components/`.
- shadcn/Base UI components: `resources/js/components/ui/`.
- Echo/Pusher setup: `resources/js/echo.js`.
- Do not use polling for export/import status or notification updates. Use Echo/WebSocket notifications or events derived from Echo messages.
- Alias: `@` maps to `resources/js`.
- Tailwind v4 sources include Laravel views, storage framework views, Blade files, and JS files.
- Keep UI consistent with the existing sidebar/dashboard visual system unless explicitly redesigning.
- User feedback convention: use global Sonner flash toasts for immediate CRUD/profile/action confirmations; use the notification bell for durable background events such as queued export completion/failure; use inline or modal UI only for page-specific actionable content that must persist, such as a generated password.
- Date/time convention: store backend timestamps in UTC and send ISO-like values to the frontend; format visible dates with `resources/js/lib/datetime.js` so timestamps without an explicit offset are treated as UTC and displayed in the user's browser timezone.
- Do not add React memoization hooks by default. Use them only when profiling or team patterns justify it.

## Testing and Verification

Default verification for backend changes:

1. `docker compose exec app ./vendor/bin/pint`
2. `./bin/docker-test`
3. `docker compose exec app composer validate --strict`

Default verification for frontend changes:

1. `docker compose exec app npm run build`
2. `docker compose exec app npm run typecheck`

Security checks:

1. `docker compose exec app composer audit`
2. `docker compose run --rm --no-deps app npm audit --audit-level=moderate`

Current coverage covers example tests, auth login/logout, self-registration (two-step validation, pending accounts, password setup, email correction), notification role-awareness, user export happy-path/authorization/download expiry, user import preview/confirm/authorization, and core admin user flows. Add tests for:

- Admin user CRUD, including authorization.
- Profile and password updates.
- Notifications dropdown/page/read state.
- Export failure handling and missing chunk files.
- Route coverage, especially resource routes.
- Self-delete and last-admin protection if those behaviors are required.
- Frontend behavior around WebSocket-driven export/import status updates and notifications.

## AI Agent Workflow

### Before Writing Code

1. Run `ghist status`.
2. Query TokenSave for semantic context.
3. Inspect `git status --short`.
4. Read relevant routes, models, controllers, requests, migrations, tests, and frontend pages.
5. Identify whether an existing ghist task applies. Create one for substantial new work.
6. Save the plan to ghist before editing.

### Making Changes

All `php artisan` and `composer` commands run inside the container. Prefix them with `docker compose exec app`. For scaffolding sessions that involve many `make:*` calls, consider adding a shell alias (`alias dca='docker compose exec app'`) for the duration.

1. Prefer `docker compose exec app php artisan make:*` generators for new Laravel classes when practical.
2. Use `docker compose exec app php artisan make:model Name -a` when a full model set is needed.
3. Use `docker compose exec app php artisan make:migration create_x_table` for migrations.
4. Use `docker compose exec app php artisan make:controller XController --resource` only when all resource methods are needed.
5. Use `docker compose exec app php artisan make:request StoreXRequest` for validation.
6. Use `docker compose exec app php artisan make:test XTest --unit` or `--feature`.
7. Keep changes scoped and avoid rewriting unrelated user work.

### After Writing Code

1. Run relevant formatters/checks.
2. Run `./bin/docker-test` for backend behavior changes.
3. Run `docker compose exec app npm run build` for frontend changes.
4. Run `docker compose exec app php artisan migrate:fresh --seed` when migrations/seeds change.
5. Run `docker compose exec app composer dump-autoload` if new classes are not discovered automatically.
6. Update README/AGENTS when workflows, commands, services, or architecture change.
7. Append implementation notes to the ghist task plan.

## File Structure Rules

- Service classes: `app/Services/`
- Actions/DTOs: `app/Actions/` or `app/Data/`
- Enums: `app/Enums/`
- Traits: `app/Traits/` or `app/Concerns/`
- Interfaces: `app/Contracts/`
- Mail: `app/Mail/`
- Notifications: `app/Notifications/`
- Events: `app/Events/`
- Listeners: `app/Listeners/`
- Jobs: `app/Jobs/`
- Rules: `app/Rules/`
- View composers: `app/View/Composers/`
- View components: `app/View/Components/`

## Env Files

- `.env.example` is the template.
- `.env` is local-only and must not be committed.
- `.env.docker` is a reference document for Docker defaults.
- Testing env values are configured in `phpunit.xml` and `compose.test.yaml`; `tests/TestCase.php` refuses to run against the development `laravel` database.
- Use `env()` in config files only. Use `config()` in application code.

## Dependencies to Add When Needed

- Laravel Boost: `docker compose exec app composer require laravel/boost --dev` then `docker compose exec app php artisan boost:install`.
- Pest: `docker compose exec app composer require pestphp/pest --dev --with-all-dependencies` then `docker compose exec app php artisan pest:install`, only if intentionally switching from PHPUnit.
- Laravel Debugbar: `docker compose exec app composer require barryvdh/laravel-debugbar --dev`.
- Laravel Sanctum: `docker compose exec app composer require laravel/sanctum` for API auth.
- Spatie Laravel-Permission: `docker compose exec app composer require spatie/laravel-permission` if replacing the current `is_admin` flag with RBAC.

Laravel Horizon is already installed. Do not add it again.

## Anti-Patterns to Avoid

- Do not use `env()` outside config files.
- Do not put growing business workflows directly in controllers.
- Do not register resource routes for unimplemented methods.
- Do not silently swallow partial export failures.
- Do not load unbounded datasets into memory when cursor/chunk APIs can stream them.
- Do not rely on generated `APP_KEY` in production; the entrypoint intentionally rejects that state.
- Do not commit `.env`, `storage/`, IDE files, generated build artifacts, or cache files unless explicitly required.
- Do not switch tests back to SQLite without a deliberate compatibility decision.


<!-- ghist:start -->
## Ghist - Project Memory

This project uses [ghist](https://github.com/unnecessary-special-projects/ghist) for persistent project state.

**Required:** Run `ghist status` at the start of every session.

### Workflow Rules
1. **Save plans to the task as soon as they're ready:** `cat <<'EOF' | ghist task update <id> --plan-stdin`
2. **Keep the plan current** - update it on every meaningful change as work progresses.
3. **Write implementation notes on the task** when work is complete - append a `## Implementation Notes` section to the plan via `--plan-stdin`.
4. **Ask the user before closing** a task - never auto-close.
5. **Log important decisions and thoughts** with `ghist log "message"` - these are searchable and persist across sessions.

### Release process

1. `VERSION=vX.Y.Z composer release` - runs `bin/docker-changelog` inside dev container, then Pint, then tests (dev container must be up)
2. `git tag vX.Y.Z && git push --tags` - creates and pushes the tag
3. GitHub Actions updates CHANGELOG.md on tag push (`.github/workflows/changelog.yml`) — CI calls `php bin/changelog` directly, which is fine as the runner has PHP available

### Quick Reference
- `ghist task list` - see all tasks
- `ghist task add "title"` - create a task
- `ghist task update <id> --status in_progress` - update status
- `ghist task update <id> --plan-stdin` - save or update a plan (pipe via stdin)
- `ghist log "message"` - record a decision or note
- `ghist skills show <name>` - read detailed skill instructions

### Available Skills
- `ghist skills show context-sync` - session start/end protocol
- `ghist skills show task-workflow` - find -> plan -> execute -> complete loop (statuses: todo, in_planning, in_progress, done, blocked)
- `ghist skills show auto-completion` - auto-detect task completion
- `ghist skills show log-thinking` - log decisions and reasoning
- `ghist skills show commit-link` - link git commits to tasks automatically
<!-- ghist:end -->
