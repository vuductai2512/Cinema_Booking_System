import { randomBytes, randomInt } from 'node:crypto';
import { transaction } from '../../../shared/mysql.js';
import { StaffApiError, conflict, invalid, missing } from '../../../shared/staff-http.js';
import { SESSION_TTL_MS, hashSessionToken } from '../../../shared/middlewares/auth.js';
import {
  createCustomerUser,
  createSession,
  deleteAllUserSessions,
  deleteSessionByHash,
  findUserByEmail,
  findUserById,
  findUserByPhone,
  purgeExpiredSessions,
  updateUserEmail,
  updateUserPassword,
  updateUserPhone,
  updateUserProfile,
} from '../repositories/authRepository.js';
import { hashPassword, verifyPassword } from './password.js';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const OTP_TTL_MS = 5 * 60 * 1000;

const loginAttempts = new Map();
const registerOtpStore = new Map();
const forgotOtpStore = new Map();
const profileEmailOtpStore = new Map();
const profilePhoneOtpStore = new Map();

export function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    fullName: row.fullName,
    email: row.email ?? '',
    phone: row.phone ?? '',
    role: row.role,
    ...(row.createdAt ? { createdAt: new Date(row.createdAt).toISOString() } : {}),
  };
}

export async function requestRegisterOtp({ phone, email, fullName }) {
  const existingPhone = await findUserByPhone(phone);
  if (existingPhone) {
    throw conflict('PHONE_EXISTS', 'Số điện thoại này đã được đăng ký. Vui lòng đăng nhập.');
  }
  if (email) {
    const existingEmail = await findUserByEmail(email);
    if (existingEmail) {
      throw conflict('EMAIL_EXISTS', 'Email này đã được đăng ký cho tài khoản khác.');
    }
  }

  const otp = String(randomInt(100000, 1000000));
  const expiresAt = Date.now() + OTP_TTL_MS;

  registerOtpStore.set(phone, {
    phone,
    email: email ?? null,
    fullName: fullName ?? null,
    otp,
    expiresAt,
  });

  console.log(`[TACINE OTP] Mã OTP đăng ký cho SĐT ${phone}: ${otp} (hiệu lực 5 phút)`);

  return {
    phone,
    expiresAt: new Date(expiresAt).toISOString(),
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    message: `Mã OTP 6 số đã được gửi tới số điện thoại ${phone} (hiệu lực 5 phút).`,
    ...(process.env.NODE_ENV !== 'production' ? { demoOtp: otp } : {}),
  };
}

export async function verifyRegisterOtpAndCreate({ fullName, phone, email, otp, password }) {
  const record = registerOtpStore.get(phone);
  if (!record) {
    throw invalid('Chưa có yêu cầu OTP cho số điện thoại này hoặc mã đã hết hạn. Vui lòng gửi lại mã.');
  }
  if (Date.now() > record.expiresAt) {
    registerOtpStore.delete(phone);
    throw invalid('Mã OTP đã hết hạn (5 phút). Vui lòng bấm Gửi lại mã mới.');
  }
  if (record.otp !== otp) {
    throw invalid('Mã OTP không chính xác. Vui lòng kiểm tra lại.');
  }

  const finalEmail = email ?? record.email ?? null;
  const user = await registerCustomer({
    fullName: fullName || record.fullName || `Thành viên ${phone.slice(-4)}`,
    email: finalEmail,
    phone,
    password,
  });

  registerOtpStore.delete(phone);
  return user;
}

export async function registerCustomer({ fullName, email, phone, password }) {
  const existingPhone = await findUserByPhone(phone);
  if (existingPhone) {
    throw conflict('PHONE_EXISTS', 'Số điện thoại này đã được đăng ký.');
  }
  if (email) {
    const existingEmail = await findUserByEmail(email);
    if (existingEmail) {
      throw conflict('EMAIL_EXISTS', 'Email này đã được đăng ký.');
    }
  }

  const passwordHash = await hashPassword(password);
  try {
    const created = await createCustomerUser({ fullName, email: email ?? null, phone, passwordHash });
    return sanitizeUser(created);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw conflict('ACCOUNT_EXISTS', 'Số điện thoại hoặc email này đã được đăng ký.');
    }
    throw error;
  }
}

function checkLoginLockout(key) {
  const record = loginAttempts.get(key);
  if (!record) return;
  if (record.lockedUntil && record.lockedUntil > Date.now()) {
    const minutesLeft = Math.ceil((record.lockedUntil - Date.now()) / 60000);
    throw new StaffApiError(
      429,
      'ACCOUNT_LOCKED',
      `Bạn đã nhập sai mật khẩu quá ${MAX_LOGIN_ATTEMPTS} lần liên tiếp. Tài khoản tạm khóa trong ${minutesLeft} phút.`,
    );
  }
  if (record.lockedUntil && record.lockedUntil <= Date.now()) {
    loginAttempts.delete(key);
  }
}

function recordFailedLogin(key) {
  const current = loginAttempts.get(key) ?? { count: 0, lockedUntil: null };
  const nextCount = current.count + 1;
  if (nextCount >= MAX_LOGIN_ATTEMPTS) {
    loginAttempts.set(key, { count: nextCount, lockedUntil: Date.now() + LOCKOUT_WINDOW_MS });
    throw new StaffApiError(
      429,
      'ACCOUNT_LOCKED',
      `Bạn đã nhập sai mật khẩu ${MAX_LOGIN_ATTEMPTS} lần liên tiếp. Tài khoản bị tạm khóa 15 phút để bảo vệ an toàn.`,
    );
  }
  loginAttempts.set(key, { count: nextCount, lockedUntil: null });
  const remaining = MAX_LOGIN_ATTEMPTS - nextCount;
  throw new StaffApiError(
    401,
    'INVALID_CREDENTIALS',
    `Thông tin đăng nhập hoặc mật khẩu không đúng. Bạn còn ${remaining} lần thử trước khi tạm khóa 15 phút.`,
  );
}

export async function loginUser(
  { identifier, isEmail, password },
  { userAgent, ipAddress, previousTokenHash },
) {
  checkLoginLockout(identifier);
  const user = isEmail ? await findUserByEmail(identifier) : await findUserByPhone(identifier);
  if (!user) {
    recordFailedLogin(identifier);
  }
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    recordFailedLogin(identifier);
  }
  loginAttempts.delete(identifier);

  const rawToken = randomBytes(32).toString('hex');
  const sessionTokenHash = hashSessionToken(rawToken);
  const csrfToken = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await transaction(async (conn) => {
    if (previousTokenHash) {
      await deleteSessionByHash(previousTokenHash, conn);
    }
    await purgeExpiredSessions(conn);
    await createSession(
      {
        sessionTokenHash,
        userId: user.id,
        csrfToken,
        expiresAt,
        userAgent: userAgent ? String(userAgent).slice(0, 255) : null,
        ipAddress: ipAddress ? String(ipAddress).slice(0, 45) : null,
      },
      conn,
    );
  });

  return {
    user: sanitizeUser(user),
    rawToken,
    csrfToken,
    expiresAt: expiresAt.toISOString(),
  };
}

export async function logoutSession(sessionTokenHash) {
  if (!sessionTokenHash) return;
  // Quy tắc M1.6.3: Đăng xuất chỉ hủy phiên, không tự hủy đơn đang PENDING_PAYMENT.
  await deleteSessionByHash(sessionTokenHash);
}

export async function getProfile(userId) {
  const user = await findUserById(userId);
  if (!user) throw missing('Tài khoản không tồn tại.');
  return sanitizeUser(user);
}

export async function updateProfile(userId, { fullName, phone }) {
  if (phone !== undefined) {
    const existingPhone = await findUserByPhone(phone);
    if (existingPhone && String(existingPhone.id) !== String(userId)) {
      throw conflict('PHONE_EXISTS', 'Số điện thoại này đã thuộc tài khoản khác.');
    }
  }
  const updated = await updateUserProfile(userId, { fullName, phone });
  if (!updated) throw missing('Tài khoản không tồn tại.');
  return sanitizeUser(updated);
}

export async function requestProfileEmailOtp(userId, { email }) {
  const existing = await findUserByEmail(email);
  if (existing && String(existing.id) !== String(userId)) {
    throw conflict('EMAIL_EXISTS', 'Email này đã được sử dụng cho tài khoản khác.');
  }
  const otp = String(randomInt(100000, 1000000));
  const expiresAt = Date.now() + OTP_TTL_MS;
  profileEmailOtpStore.set(`${userId}:${email}`, { otp, expiresAt });
  console.log(`[TACINE EMAIL OTP] User ${userId} -> ${email}: ${otp}`);
  return {
    email,
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    message: `Mã OTP đã gửi đến email ${email} (hiệu lực 5 phút).`,
    ...(process.env.NODE_ENV !== 'production' ? { demoOtp: otp } : {}),
  };
}

export async function verifyProfileEmailOtp(userId, { email, otp }) {
  const key = `${userId}:${email}`;
  const record = profileEmailOtpStore.get(key);
  if (!record) throw invalid('Chưa có mã OTP cho email này hoặc mã đã hết hạn.');
  if (Date.now() > record.expiresAt) {
    profileEmailOtpStore.delete(key);
    throw invalid('Mã OTP đã hết hạn (5 phút). Vui lòng lấy mã mới.');
  }
  if (record.otp !== otp) throw invalid('Mã OTP không chính xác.');
  const existing = await findUserByEmail(email);
  if (existing && String(existing.id) !== String(userId)) {
    throw conflict('EMAIL_EXISTS', 'Email này đã được sử dụng cho tài khoản khác.');
  }
  const updated = await updateUserEmail(userId, email);
  profileEmailOtpStore.delete(key);
  return sanitizeUser(updated);
}

export async function requestProfilePhoneOtp(userId, { phone }) {
  const existing = await findUserByPhone(phone);
  if (existing && String(existing.id) !== String(userId)) {
    throw conflict('PHONE_EXISTS', 'Số điện thoại này đã thuộc tài khoản khác.');
  }
  const otp = String(randomInt(100000, 1000000));
  const expiresAt = Date.now() + OTP_TTL_MS;
  profilePhoneOtpStore.set(`${userId}:${phone}`, { otp, expiresAt });
  console.log(`[TACINE PHONE OTP] User ${userId} -> ${phone}: ${otp}`);
  return {
    phone,
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    message: `Mã OTP đã gửi đến số điện thoại ${phone} (hiệu lực 5 phút).`,
    ...(process.env.NODE_ENV !== 'production' ? { demoOtp: otp } : {}),
  };
}

export async function verifyProfilePhoneOtp(userId, { phone, otp }) {
  const key = `${userId}:${phone}`;
  const record = profilePhoneOtpStore.get(key);
  if (!record) throw invalid('Chưa có mã OTP cho số điện thoại này hoặc mã đã hết hạn.');
  if (Date.now() > record.expiresAt) {
    profilePhoneOtpStore.delete(key);
    throw invalid('Mã OTP đã hết hạn (5 phút). Vui lòng lấy mã mới.');
  }
  if (record.otp !== otp) throw invalid('Mã OTP không chính xác.');
  const existing = await findUserByPhone(phone);
  if (existing && String(existing.id) !== String(userId)) {
    throw conflict('PHONE_EXISTS', 'Số điện thoại này đã thuộc tài khoản khác.');
  }
  const updated = await updateUserPhone(userId, phone);
  profilePhoneOtpStore.delete(key);
  return sanitizeUser(updated);
}

export async function requestForgotOtp({ phone }) {
  const user = await findUserByPhone(phone);
  if (!user) {
    throw missing('Không tìm thấy tài khoản với số điện thoại này.');
  }
  const otp = String(randomInt(100000, 1000000));
  const expiresAt = Date.now() + OTP_TTL_MS;
  forgotOtpStore.set(phone, { userId: user.id, phone, otp, expiresAt });
  console.log(`[TACINE FORGOT OTP] Mã OTP khôi phục cho SĐT ${phone}: ${otp}`);
  return {
    phone,
    expiresAt: new Date(expiresAt).toISOString(),
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    message: `Mã OTP khôi phục đã gửi tới số điện thoại ${phone} (hiệu lực 5 phút).`,
    ...(process.env.NODE_ENV !== 'production' ? { demoOtp: otp } : {}),
  };
}

export async function resetPasswordWithOtp({ phone, otp, newPassword }) {
  const record = forgotOtpStore.get(phone);
  if (!record) {
    throw invalid('Chưa có yêu cầu khôi phục mật khẩu hoặc mã OTP đã hết hạn.');
  }
  if (Date.now() > record.expiresAt) {
    forgotOtpStore.delete(phone);
    throw invalid('Mã OTP đã hết hạn (5 phút). Vui lòng gửi lại mã mới.');
  }
  if (record.otp !== otp) {
    throw invalid('Mã OTP không chính xác.');
  }

  const nextHash = await hashPassword(newPassword);
  await transaction(async (conn) => {
    await updateUserPassword(record.userId, nextHash, conn);
    await deleteAllUserSessions(record.userId, conn);
  });

  forgotOtpStore.delete(phone);
  loginAttempts.delete(phone);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await findUserById(userId);
  if (!user) throw missing('Tài khoản không tồn tại.');

  const matched = await verifyPassword(currentPassword, user.passwordHash);
  if (!matched) {
    throw new StaffApiError(400, 'INVALID_CURRENT_PASSWORD', 'Mật khẩu hiện tại không đúng.');
  }

  const nextHash = await hashPassword(newPassword);
  // Quy tắc M1.7: Đổi mật khẩu thành công phải thu hồi toàn bộ phiên cũ và yêu cầu đăng nhập lại.
  await transaction(async (conn) => {
    await updateUserPassword(userId, nextHash, conn);
    await deleteAllUserSessions(userId, conn);
  });
}
