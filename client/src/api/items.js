const configuredBase = (import.meta.env.VITE_API_URL ?? '').trim();
const baseUrl = (configuredBase || '/api').replace(/\/+$/, '');

/**
 * Error thrown for failed API calls. `details` contains field-level validation
 * issues from the server when available, so forms can highlight inputs.
 */
export class ApiError extends Error {
  constructor(message, { status = 0, code = 'REQUEST_FAILED', details = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  let response;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    // Preserve AbortError so callers can ignore cancelled requests.
    if (error?.name === 'AbortError') throw error;

    throw new ApiError('Unable to reach the server. Check your connection and try again.', {
      code: 'NETWORK_ERROR',
    });
  }

  if (response.status === 204) return null;

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // A non-JSON body (for example, a proxy error page) is handled below.
  }

  if (!response.ok) {
    const info = payload?.error;

    throw new ApiError(
      info?.message ?? `The request failed with status ${response.status}. Please try again.`,
      {
        status: response.status,
        code: info?.code ?? 'REQUEST_FAILED',
        details: Array.isArray(info?.details) ? info.details : [],
      },
    );
  }

  return payload;
}

function buildQueryString(params) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

export const itemsApi = {
  /** Returns `{ data, meta }` for the board listing. */
  list(params = {}, signal) {
    return request(`/items${buildQueryString(params)}`, { signal });
  },

  /** Returns the board-wide counters object. */
  async stats(signal) {
    const payload = await request('/items/stats', { signal });
    return payload.data;
  },

  async create(values) {
    const payload = await request('/items', { method: 'POST', body: values });
    return payload.data;
  },

  async update(id, values) {
    const payload = await request(`/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: values,
    });
    return payload.data;
  },

  async remove(id) {
    await request(`/items/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
