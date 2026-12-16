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
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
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
