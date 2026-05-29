# ── Composer Binary ───────────────────────────────────────────
FROM composer:2 AS composer-bin

# ── PHP Extensions Builder ────────────────────────────────────
FROM php:8.5-fpm-alpine AS php-builder

RUN apk add --no-cache \
    $PHPIZE_DEPS \
    linux-headers \
    icu-dev \
    libpng-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    oniguruma-dev \
    libxml2-dev \
    libzip-dev \
    curl-dev \
    postgresql-dev \
    sqlite-dev

RUN docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo \
        pdo_pgsql \
        pdo_sqlite \
        pcntl \
        intl \
        mbstring \
        exif \
        bcmath \
        gd \
        zip \
        xml \
        curl

RUN pecl install redis \
    && docker-php-ext-enable redis

# ── Composer Dependencies ────────────────────────────────────
FROM php-builder AS composer-deps

WORKDIR /app
COPY --from=composer-bin /usr/bin/composer /usr/bin/composer
COPY composer.json composer.lock ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --no-progress \
    --no-scripts \
    --optimize-autoloader

# ── Node Assets Builder ──────────────────────────────────────
FROM node:22-alpine AS node-assets

WORKDIR /app
COPY package.json ./
COPY package-lock.json* ./
RUN if [ -f package-lock.json ]; then \
        npm ci --ignore-scripts; \
    else \
        npm install --ignore-scripts; \
    fi

COPY vite.config.js ./
COPY resources/ resources/
RUN npm run build

# ── Production Image ─────────────────────────────────────────
FROM php:8.5-fpm-alpine AS production

RUN apk add --no-cache \
    nginx \
    supervisor \
    icu-libs \
    postgresql-client \
    postgresql-libs \
    sqlite-libs \
    libpng \
    libjpeg-turbo \
    freetype \
    oniguruma \
    libxml2 \
    libzip \
    curl \
    fcgi

RUN addgroup -g 1000 laravel \
    && adduser -D -u 1000 -G laravel laravel

COPY --from=php-builder /usr/local/lib/php/extensions /usr/local/lib/php/extensions
COPY --from=php-builder /usr/local/etc/php/conf.d /usr/local/etc/php/conf.d

COPY --from=composer-deps /usr/bin/composer /usr/bin/composer
COPY --from=composer-deps /app/vendor /var/www/html/vendor

COPY --from=node-assets /app/public/build /var/www/html/public/build

COPY . /var/www/html/

COPY docker/php.ini /usr/local/etc/php/conf.d/99-laravel.ini
COPY docker/nginx.conf /etc/nginx/http.d/default.conf
COPY docker/supervisord.conf /etc/supervisord.conf
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh

RUN chmod +x /usr/local/bin/entrypoint.sh \
    && chown -R laravel:laravel /var/www/html \
    && rm -f /var/www/html/.env \
    && rm -rf /var/www/html/bootstrap/cache/*.php \
    && rm -rf /var/www/html/tests \
    && rm -rf /var/www/html/docker

RUN mkdir -p /var/www/html/storage/framework/views \
    && mkdir -p /var/www/html/storage/framework/cache/data \
    && mkdir -p /var/www/html/storage/logs \
    && mkdir -p /var/www/html/bootstrap/cache \
    && chown -R laravel:laravel /var/www/html/storage /var/www/html/bootstrap/cache

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -fsS http://127.0.0.1/ >/dev/null || exit 1

ENTRYPOINT ["entrypoint.sh"]
CMD ["supervisord", "-c", "/etc/supervisord.conf"]

# ── Development Image ────────────────────────────────────────
FROM production AS development

ARG XDEBUG_VERSION=3.5.1

RUN apk add --no-cache \
    $PHPIZE_DEPS \
    linux-headers \
    git \
    nodejs \
    npm \
    postgresql-dev

RUN set -eux; \
    for attempt in 1 2 3; do \
        pecl clear-cache || true; \
        if pecl install "xdebug-${XDEBUG_VERSION}"; then \
            docker-php-ext-enable xdebug; \
            exit 0; \
        fi; \
        echo "Xdebug install failed on attempt ${attempt}; retrying..." >&2; \
        sleep 2; \
    done; \
    exit 1

COPY docker/php-dev.ini /usr/local/etc/php/conf.d/99-laravel-dev.ini

COPY --from=composer-deps /usr/bin/composer /usr/bin/composer
