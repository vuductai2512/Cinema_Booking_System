import { createHash, timingSafeEqual } from 'node:crypto';
import { findActiveSession } from '../../modules/auth/repositories/authRepository.js';
import { StaffApiError, checkWriteOrigin } from '../staff-http.js';

export const SESSION_COOKIE_NAME = 'tacine_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashSessionToken(rawToken) {
  return createHash('sha256').update(rawToken).digest('hex');
}

export function readCookie(req, name) {
  const header = req.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) {
      return decodeURIComponent(trimmed.slice(name.length + 1));
    }
  }
  return null;
}

export function cookieOptions(req, maxAge) {
  const secure = process.env.NODE_ENV === 'production' || Boolean(req.secure);
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

function safeTokenEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function attachSession(req, res, next) {
  const rawToken = readCookie(req, SESSION_COOKIE_NAME);
  if (!rawToken) return next();

  try {
    const tokenHash = hashSessionToken(rawToken);
    const session = await findActiveSession(tokenHash);
    if (!session) {
      res.clearCookie(SESSION_COOKIE_NAME, cookieOptions(req));
      return next();
    }
    const user = {
      id: String(session.id),
      fullName: session.fullName,
      email: session.email,
      phone: session.phone ?? '',
      role: session.role,
    };
    req.user = user;
    req.session = {
      tokenHash,
      csrfToken: session.csrfToken,
      expiresAt: new Date(session.expiresAt).toISOString(),
      user,
    };
    return next();
  } catch (error) {
    // Nếu DB chưa sẵn sàng khi gọi route công khai, để route tự xử lý thay vì chặn mọi request.
    if (
      ['ECONNREFUSED', 'ETIMEDOUT', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR', 'ER_NO_SUCH_TABLE'].includes(
        error.code,
      )
    ) {
      return next();
    }
    return next(error);
  }
}

export function verifyCsrf(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  checkWriteOrigin(req);

  // Chỉ yêu cầu X-CSRF-Token khi request đang dùng phiên M1 (cookie HttpOnly).
  if (req.session?.csrfToken) {
    const headerToken = req.get('x-csrf-token');
    if (!safeTokenEqual(headerToken, req.session.csrfToken)) {
      throw new StaffApiError(403, 'CSRF_INVALID', 'Phiên làm việc không hợp lệ (CSRF). Vui lòng tải lại trang.');
    }
  }
  return next();
}

export function getCurrentUser(req) {
  return req.user ?? req.session?.user ?? null;
}

export function requireAuth(req, _res, next) {
  const user = getCurrentUser(req);
  if (!user?.id) {
    throw new StaffApiError(401, 'SIGN_IN_REQUIRED', 'Bạn cần đăng nhập để thực hiện thao tác này.');
  }
  req.user = user;
  return next();
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    requireAuth(req, res, () => {
      if (!allowedRoles.includes(req.user.role)) {
        throw new StaffApiError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập chức năng này.');
      }
      next();
    });
  };
}

export const requireStaff = requireRole('STAFF');
