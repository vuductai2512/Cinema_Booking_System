import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { db } from './mysql.js';
import { StaffApiError, checkWriteOrigin, one } from './staff-http.js';

const hash = promisify(scrypt);
const sessions = new Map();
const attempts = new Map();
const cookieName = 'tacine_staff_demo';
const sessionMs = 8 * 60 * 60 * 1000;
const attemptMs = 5 * 60 * 1000;

function config(req) {
  const email = process.env.DEMO_STAFF_EMAIL?.trim().toLowerCase();
  const password = process.env.DEMO_STAFF_PASSWORD;
  const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  return process.env.NODE_ENV !== 'production' && loopback && email && password?.length >= 12
    ? { email, password }
    : null;
}

function sessionToken(req) {
  return req.get('cookie')?.split(';').map(item => item.trim())
    .find(item => item.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
}

function currentUser(req) {
  const sessionUser = req.user ?? req.session?.user;
  if (sessionUser) return sessionUser;
  if (!config(req)) return null;
  const token = sessionToken(req);
  const session = sessions.get(token);
  if (session && session.expires > Date.now()) return session.user;
  sessions.delete(token);
  return null;
}

export function requireStaff(req, _res, next) {
  const user = currentUser(req);
  if (!user?.id) throw new StaffApiError(401, 'SIGN_IN_REQUIRED', 'Bạn cần đăng nhập.');
  if (user.role !== 'STAFF') {
    throw new StaffApiError(403, 'STAFF_ONLY', 'Chỉ nhân viên được truy cập.');
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) checkWriteOrigin(req);
  req.staff = user;
  next();
}

export function staffSession(req) {
  const user = currentUser(req);
  return {
    user: user ? { id: String(user.id), fullName: user.fullName, role: user.role } : null,
    demoEnabled: Boolean(config(req)),
    demoSession: Boolean(config(req) && sessions.has(sessionToken(req))),
  };
}

function safeEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function startStaffDemo(req, res) {
  checkWriteOrigin(req);
  const demo = config(req);
  if (!demo) throw new StaffApiError(404, 'NOT_FOUND', 'Đăng nhập demo chưa được bật.');
  const key = req.socket.remoteAddress;
  const now = Date.now();
  const attempt = attempts.get(key);
  if (attempt?.expires > now && attempt.count >= 8) {
    throw new StaffApiError(429, 'TOO_MANY_ATTEMPTS', 'Hãy thử lại sau 5 phút.');
  }
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || password.length > 512
      || !safeEqual(email.trim().toLowerCase(), demo.email) || !safeEqual(password, demo.password)) {
    const counter = attempt?.expires > now ? attempt : { count: 0, expires: now + attemptMs };
    counter.count += 1;
    attempts.set(key, counter);
    throw new StaffApiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
  }
  attempts.delete(key);
  let user = await one(db(), 'SELECT id, full_name AS fullName, role FROM users WHERE email = ?', [demo.email]);
  if (!user) {
    const salt = randomBytes(16).toString('hex');
    const value = (await hash(demo.password, salt, 64)).toString('hex');
    await db().execute(
      "INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, 'STAFF') ON DUPLICATE KEY UPDATE id = id",
      ['Nhân viên demo TaCine', demo.email, 'scrypt:' + salt + ':' + value],
    );
    user = await one(db(), 'SELECT id, full_name AS fullName, role FROM users WHERE email = ?', [demo.email]);
  }
  if (user?.role !== 'STAFF') {
    throw new StaffApiError(403, 'STAFF_ONLY', 'Email demo đã thuộc một tài khoản khách.');
  }
  for (const [token, session] of sessions) {
    if (session.expires <= now) sessions.delete(token);
  }
  sessions.delete(sessionToken(req));
  const token = randomBytes(32).toString('hex');
  sessions.set(token, { user, expires: now + sessionMs });
  res.cookie(cookieName, token, {
    httpOnly: true, sameSite: 'strict', secure: req.secure, maxAge: sessionMs, path: '/api/staff',
  });
  return { user, demoEnabled: true, demoSession: true };
}

export function endStaffDemo(req, res) {
  checkWriteOrigin(req);
  sessions.delete(sessionToken(req));
  res.clearCookie(cookieName, { httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api/staff' });
  return { user: null, demoEnabled: Boolean(config(req)), demoSession: false };
}
