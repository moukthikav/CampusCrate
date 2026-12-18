const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toValidDate(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Format a date for display. Date-only strings (used for "occurred on") are
 * treated as calendar dates in UTC so they never shift by a day across
 * time zones.
 */
export function formatDate(value, options = {}) {
  const { month = 'short', day = 'numeric', year = 'numeric' } = options;
  const date = toValidDate(value);
  if (!date) return '—';

  const isDateOnly = typeof value === 'string' && DATE_ONLY_PATTERN.test(value);

  return new Intl.DateTimeFormat(undefined, {
    month,
    day,
    year,
    ...(isDateOnly ? { timeZone: 'UTC' } : {}),
  }).format(date);
}

/** Short relative time such as "Just now", "4 min ago", or "2 days ago". */
export function formatRelative(value, now = Date.now()) {
  const date = toValidDate(value);
  if (!date) return '—';

  const diffSeconds = Math.round((now - date.getTime()) / 1000);

  if (diffSeconds < 45) return 'Just now';
  if (diffSeconds < 3600) {
    const minutes = Math.max(1, Math.round(diffSeconds / 60));
    return `${minutes} min ago`;
  }
  if (diffSeconds < 86400) {
    const hours = Math.round(diffSeconds / 3600);
    return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  }
  if (diffSeconds < 7 * 86400) {
    const days = Math.round(diffSeconds / 86400);
    return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  }

  return formatDate(date);
}

/** UTC "today" in YYYY-MM-DD form, matching the server's date validation. */
export function todayAsDateInput(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

/** Convert a stored occurredAt value into a value for `<input type="date">`. */
export function toDateInputValue(value) {
  const date = toValidDate(value);
  if (!date) return '';
  return date.toISOString().slice(0, 10);
}
