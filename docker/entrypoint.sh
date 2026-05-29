#!/bin/sh
set -e

write_env_line() {
    key="$1"
    value="$2"
    escaped_value=$(printf '%s' "$value" | sed 's/\\/\\\\/g; s/"/\\"/g')

    printf '%s="%s"\n' "$key" "$escaped_value" >> .env
}

wait_for_postgres() {
    if [ "${DB_CONNECTION:-pgsql}" != "pgsql" ] \
        && [ "${DB_CONNECTION:-pgsql}" != "postgres" ] \
        && [ "${DB_CONNECTION:-pgsql}" != "postgresql" ]; then
        return
    fi

    timeout="${DB_WAIT_TIMEOUT:-60}"

    # timeout=0 means skip the wait entirely (e.g. during composer/npm installs with --no-deps)
    if [ "$timeout" -eq 0 ]; then
        return
    fi

    elapsed=0

    echo "Waiting for PostgreSQL at ${DB_HOST:-db}:${DB_PORT:-5432}..."
    until pg_isready -h "${DB_HOST:-db}" -p "${DB_PORT:-5432}" -U "${DB_USERNAME:-laravel}" -d "${DB_DATABASE:-laravel}" 2>/dev/null; do
        if [ "$elapsed" -ge "$timeout" ]; then
            echo "PostgreSQL did not become ready within ${timeout}s." >&2
            exit 1
        fi

        sleep 2
        elapsed=$((elapsed + 2))
    done
    echo "PostgreSQL ready."
}

create_env_file() {
    echo "Creating .env from environment..."
    : > .env

    write_env_line APP_NAME "${APP_NAME:-Laravel}"
    write_env_line APP_ENV "${APP_ENV:-production}"
    write_env_line APP_DEBUG "${APP_DEBUG:-false}"
    write_env_line APP_URL "${APP_URL:-http://localhost}"
    write_env_line APP_KEY "${APP_KEY:-}"
    write_env_line DB_CONNECTION "${DB_CONNECTION:-pgsql}"
    write_env_line DB_HOST "${DB_HOST:-db}"
    write_env_line DB_PORT "${DB_PORT:-5432}"
    write_env_line DB_DATABASE "${DB_DATABASE:-laravel}"
    write_env_line DB_USERNAME "${DB_USERNAME:-laravel}"
    write_env_line DB_PASSWORD "${DB_PASSWORD:-secret}"
    write_env_line CACHE_STORE "${CACHE_STORE:-database}"
    write_env_line QUEUE_CONNECTION "${QUEUE_CONNECTION:-redis}"
    write_env_line SESSION_DRIVER "${SESSION_DRIVER:-database}"
    write_env_line BROADCAST_CONNECTION "${BROADCAST_CONNECTION:-pusher}"
    write_env_line PUSHER_APP_ID "${PUSHER_APP_ID:-laravel}"
    write_env_line PUSHER_APP_KEY "${PUSHER_APP_KEY:-soketi-app-key}"
    write_env_line PUSHER_APP_SECRET "${PUSHER_APP_SECRET:-soketi-app-secret}"
    write_env_line PUSHER_HOST "${PUSHER_HOST:-soketi}"
    write_env_line PUSHER_PORT "${PUSHER_PORT:-6001}"
    write_env_line PUSHER_SCHEME "${PUSHER_SCHEME:-http}"
    write_env_line REDIS_HOST "${REDIS_HOST:-redis}"
    write_env_line REDIS_PORT "${REDIS_PORT:-6379}"
    write_env_line MAIL_MAILER "${MAIL_MAILER:-smtp}"
    write_env_line MAIL_HOST "${MAIL_HOST:-mailpit}"
    write_env_line MAIL_PORT "${MAIL_PORT:-1025}"
    write_env_line FILESYSTEM_DISK "${FILESYSTEM_DISK:-local}"
}

ensure_app_key() {
    if ! grep -q '^APP_KEY=' .env 2>/dev/null; then
        write_env_line APP_KEY ""
    fi

    app_key=$(grep '^APP_KEY=' .env 2>/dev/null | tail -n 1 | cut -d '=' -f 2- | tr -d '"')

    if [ -n "$app_key" ]; then
        return
    fi

    if [ "${APP_ENV:-production}" = "production" ]; then
        echo "APP_KEY must be supplied in production. Generate one with: php artisan key:generate --show" >&2
        exit 1
    fi

    echo "Generating APP_KEY for ${APP_ENV:-local}..."
    php artisan key:generate --force --no-interaction
}

wait_for_postgres

# Regenerate .env from environment when in Docker (compose env vars take precedence).
if [ "${FORCE_ENV:-false}" = "true" ] || [ ! -f .env ]; then
    create_env_file
fi

ensure_app_key

echo "Running package discovery..."
php artisan package:discover --no-interaction

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    echo "Running migrations..."
    php artisan migrate --force --no-interaction
fi

if [ "${RUN_SEEDERS:-false}" = "true" ]; then
    echo "Running database seeders..."
    php artisan db:seed --force --no-interaction
fi

if [ "${APP_ENV:-production}" = "production" ]; then
    echo "Caching configuration..."
    php artisan config:cache
    php artisan route:cache
    php artisan view:cache
fi

if [ ! -L "public/storage" ]; then
    php artisan storage:link
fi

exec "$@"
