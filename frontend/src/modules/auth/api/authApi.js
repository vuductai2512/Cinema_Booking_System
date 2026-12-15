import { apiRequest, setCsrfToken } from '../../../shared/api/client.js';

export async function fetchSessionState() {
  const { data } = await apiRequest('/auth/session');
  setCsrfToken(data.csrfToken ?? null);
  return data;
}

export async function fetchMe() {
  const { data } = await apiRequest('/auth/me');
  setCsrfToken(data.csrfToken ?? null);
  return data;
}

export async function requestRegisterOtp({ phone, email, fullName }) {
  const { data } = await apiRequest('/auth/register/request-otp', {
    method: 'POST',
    body: JSON.stringify({ phone, email: email || undefined, fullName: fullName || undefined }),
  });
  return data;
}

export async function verifyRegisterOtp({ fullName, phone, email, otp, password, confirmPassword }) {
  const { data } = await apiRequest('/auth/register/verify-otp', {
    method: 'POST',
    body: JSON.stringify({
      fullName,
      phone,
      email: email || undefined,
      otp,
      password,
      confirmPassword,
    }),
  });
  return data.user;
}

export async function requestForgotOtp({ phone }) {
  const { data } = await apiRequest('/auth/forgot/request-otp', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
  return data;
}

export async function resetPasswordWithOtp({ phone, otp, newPassword, confirmPassword }) {
  const { data } = await apiRequest('/auth/forgot/reset-password', {
    method: 'POST',
    body: JSON.stringify({ phone, otp, newPassword, confirmPassword }),
  });
  return data;
}

export async function registerAccount({ fullName, email, phone, password, confirmPassword }) {
  const { data } = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName, email: email || undefined, phone, password, confirmPassword }),
  });
  return data.user;
}

export async function loginAccount({ identifier, email, phone, password }) {
  const { data } = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: identifier ?? email ?? phone, password }),
  });
  setCsrfToken(data.csrfToken ?? null);
  return data;
}

export async function logoutAccount() {
  await apiRequest('/auth/logout', { method: 'POST' });
  setCsrfToken(null);
}

export async function updateMyProfile({ fullName, phone }) {
  const { data } = await apiRequest('/me', {
    method: 'PATCH',
    body: JSON.stringify(phone !== undefined ? { fullName, phone } : { fullName }),
  });
  return data.user;
}

export async function requestMyEmailOtp({ email }) {
  const { data } = await apiRequest('/me/email/request-otp', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return data;
}

export async function verifyMyEmailOtp({ email, otp }) {
  const { data } = await apiRequest('/me/email/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  });
  return data.user;
}

export async function requestMyPhoneOtp({ phone }) {
  const { data } = await apiRequest('/me/phone/request-otp', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
  return data;
}

export async function verifyMyPhoneOtp({ phone, otp }) {
  const { data } = await apiRequest('/me/phone/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ phone, otp }),
  });
  return data.user;
}

export async function changeMyPassword({ currentPassword, newPassword, confirmPassword }) {
  const { data } = await apiRequest('/me/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
  });
  setCsrfToken(null);
  return data;
}

export async function fetchMyBookings({ cinemaId } = {}) {
  const query = cinemaId ? `?${new URLSearchParams({ cinemaId })}` : '';
  const { data } = await apiRequest(`/me/bookings${query}`);
  return Array.isArray(data) ? data : data?.items ?? [];
}

export async function fetchMyTicketDetail(code) {
  const { data } = await apiRequest(`/me/tickets/${encodeURIComponent(code)}`);
  return data;
}

export async function checkShowtimeAvailability(showtimeId) {
  const { data } = await apiRequest(`/discovery/showtimes/${encodeURIComponent(showtimeId)}`);
  return data;
}
