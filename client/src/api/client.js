const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

const TOKEN_KEY = 'reloop_token';

let unauthorizedHandler = null;

export class ApiClientError extends Error {
  constructor({ status = 0, code = 'REQUEST_FAILED', message, details = [], fieldErrors = {} }) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.fieldErrors = fieldErrors;
  }
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function buildFieldErrors(code, message, details) {
  const map = {};
  for (const item of details) {
    if (item?.field && !map[item.field]) {
      map[item.field] = item.message;
    }
  }
  if (code === 'DUPLICATE_PRODUCT_ID' && !map.productId) {
    map.productId = message;
  }
  return map;
}

export async function apiRequest(path, options = {}) {
  const { headers, skipAuth = false, ...rest } = options;
  const token = skipAuth ? null : getStoredToken();

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }
    throw new ApiClientError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Please check that the API is running.',
    });
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const code = payload?.error?.code || 'REQUEST_FAILED';
    const message =
      payload?.error?.message || `Request failed with status ${response.status}`;
    const details = Array.isArray(payload?.error?.details)
      ? payload.error.details
      : [];

    if (response.status === 401 && path !== '/auth/login') {
      setStoredToken(null);
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    throw new ApiClientError({
      status: response.status,
      code,
      message,
      details,
      fieldErrors: buildFieldErrors(code, message, details),
    });
  }

  return payload;
}
