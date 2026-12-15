const base = new URL(import.meta.env.VITE_API_BASE_URL || `http://${window.location.hostname}:3000/api`, window.location.origin);
// Keep session cookies on the same loopback hostname as the Vite page.
const loopback = ['localhost', '127.0.0.1'];
if (import.meta.env.DEV && loopback.includes(base.hostname) && loopback.includes(window.location.hostname)) {
  base.hostname = window.location.hostname;
}
const baseUrl = base.href.replace(/\/$/, '');

let csrfToken = null;

export function setCsrfToken(token) {
  csrfToken = typeof token === 'string' && token ? token : null;
}

export function getCsrfToken() {
  return csrfToken;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { 'Content-Type': 'application/json', ...options.headers };

  if (MUTATING_METHODS.has(method) && csrfToken && !headers['X-CSRF-Token']) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  let response;
  try {
    response = await fetch(baseUrl + path, {
      ...options,
      method,
      credentials: 'include',
      headers,
    });
  } catch (cause) {
    throw new Error('Không kết nối được API TaCine. Kiểm tra backend đang chạy.', { cause });
  }

  if (response.status === 204) return null;
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload.error?.message || 'Yêu cầu thất bại');
    error.code = payload.error?.code;
    error.details = payload.error?.details;
    error.status = response.status;
    throw error;
  }
  return payload;
}
