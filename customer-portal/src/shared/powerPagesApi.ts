// Centralized client for the Power Pages Web API (/_api).
// Session auth is cookie based; mutations carry the anti-forgery token.

const TOKEN_URL = '/_layout/tokenhtml';
const ANTIFORGERY_ERROR_CODE = '90040107';
const FORMATTED = 'OData.Community.Display.V1.FormattedValue';

export const formattedValue = (record: Record<string, unknown>, field: string): string | null => {
  const value = record[`${field}@${FORMATTED}`];
  return typeof value === 'string' ? value : null;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, message: string, code: string | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isSessionExpired(): boolean {
    return this.status === 401;
  }
}

let cachedToken: string | null = null;

async function getAntiForgeryToken(refresh = false): Promise<string> {
  if (cachedToken && !refresh) return cachedToken;
  const response = await fetch(TOKEN_URL, { credentials: 'same-origin' });
  if (!response.ok) throw new ApiError(response.status, 'Could not get a security token.');
  const html = await response.text();
  const match = html.match(/value="([^"]+)"/);
  if (!match) throw new ApiError(500, 'Security token missing from response.');
  cachedToken = match[1];
  return cachedToken;
}

async function readError(response: Response): Promise<ApiError> {
  let message = response.statusText || 'Request failed';
  let code: string | null = null;
  try {
    const body = await response.json();
    message = body?.error?.message ?? message;
    code = body?.error?.code ?? null;
  } catch {
    // Non-JSON error body; keep the status text.
  }
  return new ApiError(response.status, message, code);
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  prefer?: string[];
  signal?: AbortSignal;
}

export async function apiRequest<T>(url: string, options: RequestOptions = {}, retried = false): Promise<T> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'OData-MaxVersion': '4.0',
    'OData-Version': '4.0',
    Prefer: ['odata.include-annotations="*"', ...(options.prefer ?? [])].join(','),
  };
  if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    headers.__RequestVerificationToken = await getAntiForgeryToken();
  }

  const response = await fetch(url, {
    method,
    headers,
    credentials: 'same-origin',
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  if (!response.ok) {
    const error = await readError(response);
    if (!retried && error.status === 403 && error.code === ANTIFORGERY_ERROR_CODE) {
      await getAntiForgeryToken(true);
      return apiRequest<T>(url, options, true);
    }
    throw error;
  }

  if (response.status === 204) {
    const entityUrl = response.headers.get('OData-EntityId');
    return { entityUrl } as T;
  }
  return (await response.json()) as T;
}

/** Builds a /_api/<entitySet> URL; parameter values are already OData-encoded strings. */
export function buildUrl(entitySet: string, params: Record<string, string | undefined>): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(value as string)}`)
    .join('&');
  return `/_api/${entitySet}${query ? `?${query}` : ''}`;
}

/** Escapes a user-entered string for use inside an OData string literal. */
export function odataString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

/** Returns the GUID inside an OData-EntityId URL such as /_api/cr_cases(<guid>). */
export function idFromEntityUrl(entityUrl: string | null): string | null {
  const match = entityUrl?.match(/\(([0-9a-f-]{36})\)/i);
  return match ? match[1] : null;
}
