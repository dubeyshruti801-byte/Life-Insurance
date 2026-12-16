const TAB_TOKEN_KEY = 'li_tab_token';

export function getTabToken() {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(TAB_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setTabToken(token) {
  if (typeof window === 'undefined') return;
  try {
    if (token) window.sessionStorage.setItem(TAB_TOKEN_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export function clearTabToken() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(TAB_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  constructor(status, code, message, fields = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export async function apiFetch(path, options = {}) {
  const url = path.startsWith('/api/v1') ? path : `/api/v1${path.startsWith('/') ? '' : '/'}${path}`;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const tabToken = getTabToken();
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(tabToken ? { Authorization: `Bearer ${tabToken}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
    body:
      options.body && !isFormData && typeof options.body !== 'string'
        ? JSON.stringify(options.body)
        : options.body,
  });

  if (res.status === 401 && typeof window !== 'undefined') {
    clearTabToken();
    const onAuthPage = ['/login', '/register', '/'].includes(window.location.pathname);
    if (!onAuthPage && !options.skipAuthRedirect) {
      window.location.href = '/login';
    }
  }

  let json = null;
  const text = await res.text();
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok || (json && json.success === false)) {
    const err = json?.error || {};
    throw new ApiError(
      res.status,
      err.code || 'REQUEST_FAILED',
      err.message || `Request failed (${res.status})`,
      err.fields || {}
    );
  }

  return json?.data ?? json;
}
