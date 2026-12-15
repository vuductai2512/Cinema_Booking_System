import { StaffApiError, invalid, textField } from '../../../shared/staff-http.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_DIGITS_PATTERN = /^[0-9]{9,15}$/;

export function normalizeEmail(value, optional = false) {
  if (optional && (value == null || String(value).trim() === '')) {
    return null;
  }
  const email = textField(value, 'Email', 254).toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    throw invalid('Email không đúng định dạng.');
  }
  return email;
}

export function normalizePhone(value, optional = false) {
  if (optional && (value == null || String(value).trim() === '')) {
    return null;
  }
  const raw = textField(value, 'Số điện thoại', 25);
  const digits = raw.replace(/[\s.\-()]/g, '').replace(/^\+84/, '0');
  if (!PHONE_DIGITS_PATTERN.test(digits)) {
    throw invalid('Số điện thoại không hợp lệ (cần từ 9 đến 15 chữ số).');
  }
  return digits;
}

export function validatePassword(value, label = 'Mật khẩu') {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) {
    throw invalid(`${label} phải có từ 8 đến 128 ký tự.`);
  }
  return value;
}

export function validateOtpCode(value) {
  const code = typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  if (!/^[0-9]{6}$/.test(code)) {
    throw invalid('Mã OTP phải gồm đúng 6 chữ số.');
  }
  return code;
}

export function validateRequestOtpBody(body) {
  if (!body || typeof body !== 'object') {
    throw invalid('Thiếu thông tin yêu cầu mã OTP.');
  }
  const phone = normalizePhone(body.phone, false);
  const email = normalizeEmail(body.email, true);
  const fullName = body.fullName ? textField(body.fullName, 'Họ tên', 120, true) : null;
  return { phone, email, fullName };
}

export function validateVerifyRegisterOtpBody(body) {
  if (!body || typeof body !== 'object') {
    throw invalid('Thiếu thông tin xác thực đăng ký.');
  }
  const fullName = textField(body.fullName, 'Họ tên', 120);
  const phone = normalizePhone(body.phone, false);
  const email = normalizeEmail(body.email, true);
  const otp = validateOtpCode(body.otp);
  const password = validatePassword(body.password, 'Mật khẩu');
  if (body.confirmPassword !== undefined && body.confirmPassword !== password) {
    throw invalid('Mật khẩu xác nhận không khớp.');
  }
  return { fullName, phone, email, otp, password };
}

export function validateRegisterBody(body) {
  if (!body || typeof body !== 'object') {
    throw invalid('Thiếu thông tin đăng ký.');
  }
  const fullName = textField(body.fullName, 'Họ tên', 120);
  const phone = normalizePhone(body.phone, false);
  const email = normalizeEmail(body.email, true);
  const password = validatePassword(body.password, 'Mật khẩu');
  if (body.confirmPassword !== undefined && body.confirmPassword !== password) {
    throw invalid('Mật khẩu xác nhận không khớp.');
  }
  return { fullName, email, phone, password };
}

export function validateLoginBody(body) {
  if (!body || typeof body !== 'object') {
    throw invalid('Thiếu thông tin đăng nhập.');
  }
  const rawIdentifier = body.identifier ?? body.email ?? body.phone;
  const trimmed = textField(rawIdentifier, 'Email hoặc Số điện thoại', 254);
  const isEmail = trimmed.includes('@');
  const identifier = isEmail ? normalizeEmail(trimmed, false) : normalizePhone(trimmed, false);
  if (typeof body.password !== 'string' || !body.password || body.password.length > 128) {
    throw invalid('Vui lòng nhập mật khẩu.');
  }
  return { identifier, isEmail, password: body.password };
}

export function validateProfileUpdateBody(body) {
  if (!body || typeof body !== 'object') {
    throw invalid('Thiếu thông tin cập nhật hồ sơ.');
  }
  if ('role' in body) {
    throw new StaffApiError(403, 'ROLE_UPDATE_FORBIDDEN', 'Không được phép thay đổi vai trò tài khoản.');
  }
  if ('email' in body) {
    throw invalid('Vui lòng dùng chức năng Liên kết & Cập nhật Email bằng OTP.');
  }
  const fullName = textField(body.fullName, 'Họ tên', 120);
  const phone = body.phone !== undefined ? normalizePhone(body.phone, false) : undefined;
  return { fullName, phone };
}

export function validateEmailOtpRequestBody(body) {
  if (!body || typeof body !== 'object') throw invalid('Vui lòng nhập địa chỉ email.');
  return { email: normalizeEmail(body.email, false) };
}

export function validateEmailOtpVerifyBody(body) {
  if (!body || typeof body !== 'object') throw invalid('Thiếu thông tin xác thực email.');
  return {
    email: normalizeEmail(body.email, false),
    otp: validateOtpCode(body.otp),
  };
}

export function validatePhoneOtpRequestBody(body) {
  if (!body || typeof body !== 'object') throw invalid('Vui lòng nhập số điện thoại mới.');
  return { phone: normalizePhone(body.phone, false) };
}

export function validatePhoneOtpVerifyBody(body) {
  if (!body || typeof body !== 'object') throw invalid('Thiếu thông tin xác thực số điện thoại.');
  return {
    phone: normalizePhone(body.phone, false),
    otp: validateOtpCode(body.otp),
  };
}

export function validateForgotRequestBody(body) {
  if (!body || typeof body !== 'object') {
    throw invalid('Vui lòng nhập số điện thoại.');
  }
  return { phone: normalizePhone(body.phone, false) };
}

export function validateForgotResetBody(body) {
  if (!body || typeof body !== 'object') {
    throw invalid('Thiếu thông tin khôi phục mật khẩu.');
  }
  const phone = normalizePhone(body.phone, false);
  const otp = validateOtpCode(body.otp);
  const newPassword = validatePassword(body.newPassword, 'Mật khẩu mới');
  if (body.confirmPassword !== undefined && body.confirmPassword !== newPassword) {
    throw invalid('Mật khẩu xác nhận không khớp.');
  }
  return { phone, otp, newPassword };
}

export function validateChangePasswordBody(body) {
  if (!body || typeof body !== 'object') {
    throw invalid('Thiếu thông tin đổi mật khẩu.');
  }
  if (typeof body.currentPassword !== 'string' || !body.currentPassword || body.currentPassword.length > 128) {
    throw invalid('Vui lòng nhập mật khẩu hiện tại.');
  }
  const newPassword = validatePassword(body.newPassword, 'Mật khẩu mới');
  if (body.confirmPassword !== undefined && body.confirmPassword !== newPassword) {
    throw invalid('Mật khẩu xác nhận không khớp.');
  }
  if (body.currentPassword === newPassword) {
    throw invalid('Mật khẩu mới phải khác mật khẩu hiện tại.');
  }
  return { currentPassword: body.currentPassword, newPassword };
}
