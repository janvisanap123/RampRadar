/**
 * Centralised RampRadar Frontend API Client.
 * Connects strictly to the backend REST API (VITE_API_BASE_URL).
 * Security: uses AES-256-GCM encrypted HttpOnly cookies (`credentials: 'include'`)
 * so JWTs are NEVER stored in browser localStorage where XSS could read them.
 * NEVER stores Google Gemma 4 API keys or calls any AI provider directly.
 */

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1'
).replace(/\/$/, '');

export class ApiClientError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function tryRefreshSession() {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({}),
    });
    const payload = await res.json().catch(() => null);
    return Boolean(res.ok && payload?.success);
  } catch {
    return false;
  }
}

export async function apiRequest(path, options = {}, retried = false) {
  const { method = 'GET', body, isFormData = false, headers = {} } = options;

  const requestHeaders = { ...headers };
  if (!isFormData && body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      credentials: 'include', // Sends & receives encrypted HttpOnly cookies
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiClientError(
      0,
      'BACKEND_UNREACHABLE',
      'Could not reach the RampRadar backend API. Please ensure the backend server is running.',
    );
  }

  const payload = await response.json().catch(() => null);

  if (
    response.status === 401 &&
    payload?.error?.code === 'TOKEN_EXPIRED' &&
    !retried
  ) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return apiRequest(path, options, true);
    }
  }

  if (!response.ok || !payload?.success) {
    throw new ApiClientError(
      response.status,
      payload?.error?.code || 'REQUEST_FAILED',
      payload?.error?.message || `Request failed (${response.status}).`,
      payload?.error?.details,
    );
  }

  return payload;
}
