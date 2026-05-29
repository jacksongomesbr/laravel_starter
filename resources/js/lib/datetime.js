const utcOffsetPattern = /([zZ]|[+-]\d{2}:?\d{2})$/;

export function normalizeUtcTimestamp(value) {
    if (!value) {
        return null;
    }

    if (value instanceof Date) {
        return value;
    }

    const stringValue = String(value);

    return new Date(utcOffsetPattern.test(stringValue) ? stringValue : `${stringValue}Z`);
}

export function formatLocalDateTime(value, options = {}) {
    const date = normalizeUtcTimestamp(value);

    if (!date || Number.isNaN(date.getTime())) {
        return '';
    }

    return date.toLocaleString('pt-BR', options);
}

export function formatLocalDate(value, options = {}) {
    const date = normalizeUtcTimestamp(value);

    if (!date || Number.isNaN(date.getTime())) {
        return '';
    }

    return date.toLocaleDateString('pt-BR', options);
}

export function formatLocalRelativeTime(value) {
    const date = normalizeUtcTimestamp(value);

    if (!date || Number.isNaN(date.getTime())) {
        return '';
    }

    const now = new Date();
    const diff = Math.max(0, now.getTime() - date.getTime());
    const mins = Math.floor(diff / 60000);

    if (mins < 1) {
        return 'agora mesmo';
    }

    if (mins < 60) {
        return `há ${mins} min`;
    }

    const hours = Math.floor(mins / 60);

    if (hours < 24) {
        return `há ${hours} h`;
    }

    const days = Math.floor(hours / 24);

    return `há ${days} d`;
}
