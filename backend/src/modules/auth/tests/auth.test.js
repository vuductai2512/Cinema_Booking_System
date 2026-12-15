import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../services/password.js';
import {
  validateChangePasswordBody,
  validateLoginBody,
  validateProfileUpdateBody,
  validateRegisterBody,
  validateRequestOtpBody,
  validateVerifyRegisterOtpBody,
} from '../validators/authValidator.js';
import {
  getCurrentUser,
  requireAuth,
  requireStaff,
  verifyCsrf,
} from '../../../shared/middlewares/auth.js';
import { parseMovieListQuery, vietnamDayRange } from '../../discovery/validators/discoveryValidator.js';

test('password hashing uses scrypt format and verifies correctly', async () => {
  const hashed = await hashPassword('Secret@123');
  assert.match(hashed, /^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.equal(await verifyPassword('Secret@123', hashed), true);
  assert.equal(await verifyPassword('Wrong@123', hashed), false);
});

test('register validator normalizes email and enforces password rules', () => {
  const valid = validateRegisterBody({
    fullName: '  Nguyễn Văn A  ',
    email: '  Test.User@Example.COM ',
    phone: '0901234567',
    password: 'Password@123',
    confirmPassword: 'Password@123',
  });
  assert.equal(valid.fullName, 'Nguyễn Văn A');
  assert.equal(valid.email, 'test.user@example.com');
  assert.equal(valid.phone, '0901234567');

  assert.throws(
    () =>
      validateRegisterBody({
        fullName: 'A',
        email: 'a@b.com',
        phone: '0901234567',
        password: 'short',
        confirmPassword: 'short',
      }),
    (err) => err.status === 400,
  );

  assert.throws(
    () =>
      validateRegisterBody({
        fullName: 'A',
        email: 'a@b.com',
        phone: '0901234567',
        password: 'Password@123',
        confirmPassword: 'Password@456',
      }),
    (err) => err.status === 400,
  );
});

test('login validator normalizes email or phone', () => {
  const emailLogin = validateLoginBody({ email: '  STAFF@TaCine.VN ', password: 'Password@123' });
  assert.equal(emailLogin.identifier, 'staff@tacine.vn');
  assert.equal(emailLogin.isEmail, true);

  const phoneLogin = validateLoginBody({ identifier: '0901 234 567', password: 'Password@123' });
  assert.equal(phoneLogin.identifier, '0901234567');
  assert.equal(phoneLogin.isEmail, false);
});

test('OTP registration validators allow optional email and require 6-digit OTP', () => {
  const reqOtp = validateRequestOtpBody({ phone: '+84 912-345-678', email: '' });
  assert.equal(reqOtp.phone, '0912345678');
  assert.equal(reqOtp.email, null);

  const verify = validateVerifyRegisterOtpBody({
    fullName: 'Nguyễn Minh Anh',
    phone: '0912345678',
    email: '',
    otp: '123456',
    password: 'Password@123',
    confirmPassword: 'Password@123',
  });
  assert.equal(verify.email, null);
  assert.equal(verify.otp, '123456');

  assert.throws(
    () =>
      validateVerifyRegisterOtpBody({
        fullName: 'A',
        phone: '0912345678',
        otp: '123',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      }),
    (err) => err.status === 400,
  );
});

test('profile update blocks role and email changes', () => {
  assert.throws(
    () => validateProfileUpdateBody({ fullName: 'A', phone: '0901234567', role: 'STAFF' }),
    (err) => err.status === 403 && err.code === 'ROLE_UPDATE_FORBIDDEN',
  );
  assert.throws(
    () => validateProfileUpdateBody({ fullName: 'A', phone: '0901234567', email: 'new@a.com' }),
    (err) => err.status === 400,
  );
});

test('change password rejects reusing current password', () => {
  assert.throws(
    () =>
      validateChangePasswordBody({
        currentPassword: 'Password@123',
        newPassword: 'Password@123',
        confirmPassword: 'Password@123',
      }),
    (err) => err.status === 400,
  );
});

test('requireAuth and requireStaff enforce 401 and 403', () => {
  assert.throws(
    () => requireAuth({}, {}, () => {}),
    (err) => err.status === 401 && err.code === 'SIGN_IN_REQUIRED',
  );

  const customerReq = { user: { id: '2', role: 'CUSTOMER', fullName: 'Khách' } };
  assert.equal(getCurrentUser(customerReq).id, '2');
  assert.throws(
    () => requireStaff(customerReq, {}, () => {}),
    (err) => err.status === 403 && err.code === 'FORBIDDEN',
  );

  let staffAllowed = false;
  const staffReq = { user: { id: '1', role: 'STAFF', fullName: 'Nhân viên' } };
  requireStaff(staffReq, {}, () => {
    staffAllowed = true;
  });
  assert.equal(staffAllowed, true);
});

test('verifyCsrf blocks missing or invalid CSRF token on mutating requests', () => {
  const makeReq = (method, csrfHeader, origin = 'http://localhost:5173') => ({
    method,
    session: { csrfToken: 'a'.repeat(64) },
    get: (name) => {
      const lower = name.toLowerCase();
      if (lower === 'x-csrf-token') return csrfHeader;
      if (lower === 'origin') return origin;
      return undefined;
    },
  });

  // GET bypasses CSRF
  let passedGet = false;
  verifyCsrf(makeReq('GET', null), {}, () => {
    passedGet = true;
  });
  assert.equal(passedGet, true);

  // POST without token -> 403
  assert.throws(
    () => verifyCsrf(makeReq('POST', null), {}, () => {}),
    (err) => err.status === 403 && err.code === 'CSRF_INVALID',
  );

  // POST with matching token -> passes
  let passedPost = false;
  verifyCsrf(makeReq('POST', 'a'.repeat(64)), {}, () => {
    passedPost = true;
  });
  assert.equal(passedPost, true);

  // POST from disallowed origin -> 403
  assert.throws(
    () => verifyCsrf(makeReq('POST', 'a'.repeat(64), 'https://evil.example'), {}, () => {}),
    (err) => err.status === 403 && err.code === 'INVALID_ORIGIN',
  );
});

test('discovery query validator handles pagination and Vietnam timezone range', () => {
  const parsed = parseMovieListQuery({
    search: 'Wildwood',
    genreId: '3',
    cinemaId: 'CN-TT',
    date: '2026-12-16',
    page: '2',
    pageSize: '8',
  });
  assert.deepEqual(parsed, {
    search: 'Wildwood',
    genreId: '3',
    cinema: 'CN-TT',
    date: '2026-12-16',
    page: 2,
    pageSize: 8,
  });

  const { begin, end } = vietnamDayRange('2026-12-16');
  assert.equal(begin.toISOString(), '2026-12-15T17:00:00.000Z');
  assert.equal(end.toISOString(), '2026-12-16T17:00:00.000Z');
});
