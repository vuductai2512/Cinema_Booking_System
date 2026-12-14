const baseUrl = import.meta.env.VITE_API_BASE_URL || `http://${window.location.hostname}:3000/api`;
// TV1 bổ sung CSRF header khi triển khai session cho API thay đổi dữ liệu.
export async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(baseUrl + path, {
      ...options,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...options.headers },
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
