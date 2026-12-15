import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  cookieOptions,
  hashSessionToken,
  readCookie,
} from '../../../shared/middlewares/auth.js';
import {
  changePassword,
  getProfile,
  loginUser,
  logoutSession,
  registerCustomer,
  requestForgotOtp,
  requestProfileEmailOtp,
  requestProfilePhoneOtp,
  requestRegisterOtp,
  resetPasswordWithOtp,
  updateProfile,
  verifyProfileEmailOtp,
  verifyProfilePhoneOtp,
  verifyRegisterOtpAndCreate,
} from '../services/authService.js';
import {
  validateChangePasswordBody,
  validateEmailOtpRequestBody,
  validateEmailOtpVerifyBody,
  validateForgotRequestBody,
  validateForgotResetBody,
  validateLoginBody,
  validatePhoneOtpRequestBody,
  validatePhoneOtpVerifyBody,
  validateProfileUpdateBody,
  validateRegisterBody,
  validateRequestOtpBody,
  validateVerifyRegisterOtpBody,
} from '../validators/authValidator.js';

export async function handleRequestForgotOtp(req, res) {
  const payload = validateForgotRequestBody(req.body);
  const result = await requestForgotOtp(payload);
  res.json({ data: result });
}

export async function handleResetPasswordWithOtp(req, res) {
  const payload = validateForgotResetBody(req.body);
  await resetPasswordWithOtp(payload);
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions(req));
  res.json({
    data: {
      passwordReset: true,
      message: 'Đặt lại mật khẩu thành công! Mời bạn đăng nhập bằng mật khẩu mới.',
    },
  });
}

export async function handleRequestRegisterOtp(req, res) {
  const payload = validateRequestOtpBody(req.body);
  const result = await requestRegisterOtp(payload);
  res.json({ data: result });
}

export async function handleVerifyRegisterOtp(req, res) {
  const payload = validateVerifyRegisterOtpBody(req.body);
  const user = await verifyRegisterOtpAndCreate(payload);
  res.status(201).json({ data: { user } });
}

export async function handleRegister(req, res) {
  const payload = validateRegisterBody(req.body);
  const user = await registerCustomer(payload);
  res.status(201).json({ data: { user } });
}

export async function handleLogin(req, res) {
  const payload = validateLoginBody(req.body);
  const existingCookie = readCookie(req, SESSION_COOKIE_NAME);
  const previousTokenHash = existingCookie ? hashSessionToken(existingCookie) : null;

  const result = await loginUser(payload, {
    userAgent: req.get('user-agent'),
    ipAddress: req.socket.remoteAddress,
    previousTokenHash,
  });

  res.cookie(SESSION_COOKIE_NAME, result.rawToken, cookieOptions(req, SESSION_TTL_MS));
  res.json({
    data: {
      user: result.user,
      csrfToken: result.csrfToken,
      expiresAt: result.expiresAt,
    },
  });
}

export async function handleLogout(req, res) {
  const tokenHash =
    req.session?.tokenHash ??
    (() => {
      const raw = readCookie(req, SESSION_COOKIE_NAME);
      return raw ? hashSessionToken(raw) : null;
    })();

  await logoutSession(tokenHash);
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions(req));
  res.json({ data: { loggedOut: true } });
}

export async function handleGetMe(req, res) {
  const user = await getProfile(req.user.id);
  res.json({
    data: {
      user,
      csrfToken: req.session?.csrfToken ?? null,
      expiresAt: req.session?.expiresAt ?? null,
    },
  });
}

export async function handleGetSessionState(req, res) {
  if (!req.user) {
    res.json({ data: { authenticated: false, user: null, csrfToken: null } });
    return;
  }
  const user = await getProfile(req.user.id);
  res.json({
    data: {
      authenticated: true,
      user,
      csrfToken: req.session?.csrfToken ?? null,
      expiresAt: req.session?.expiresAt ?? null,
    },
  });
}

export async function handleUpdateProfile(req, res) {
  const payload = validateProfileUpdateBody(req.body);
  const user = await updateProfile(req.user.id, payload);
  res.json({ data: { user } });
}

export async function handleRequestProfileEmailOtp(req, res) {
  const payload = validateEmailOtpRequestBody(req.body);
  const result = await requestProfileEmailOtp(req.user.id, payload);
  res.json({ data: result });
}

export async function handleVerifyProfileEmailOtp(req, res) {
  const payload = validateEmailOtpVerifyBody(req.body);
  const user = await verifyProfileEmailOtp(req.user.id, payload);
  res.json({ data: { user } });
}

export async function handleRequestProfilePhoneOtp(req, res) {
  const payload = validatePhoneOtpRequestBody(req.body);
  const result = await requestProfilePhoneOtp(req.user.id, payload);
  res.json({ data: result });
}

export async function handleVerifyProfilePhoneOtp(req, res) {
  const payload = validatePhoneOtpVerifyBody(req.body);
  const user = await verifyProfilePhoneOtp(req.user.id, payload);
  res.json({ data: { user } });
}

export async function handleChangePassword(req, res) {
  const payload = validateChangePasswordBody(req.body);
  await changePassword(req.user.id, payload);
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions(req));
  res.json({
    data: {
      passwordChanged: true,
      reloginRequired: true,
      message: 'Đổi mật khẩu thành công. Tất cả phiên cũ đã được thu hồi, vui lòng đăng nhập lại.',
    },
  });
}
