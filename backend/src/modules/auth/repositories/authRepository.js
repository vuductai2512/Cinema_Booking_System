import { db } from '../../../shared/mysql.js';
import { one } from '../../../shared/staff-http.js';

export async function findUserByEmail(email, conn = db()) {
  return one(
    conn,
    `SELECT id, full_name AS fullName, email, phone, password_hash AS passwordHash, role,
            created_at AS createdAt, updated_at AS updatedAt
     FROM users WHERE email = ?`,
    [email],
  );
}

export async function findUserByPhone(phone, conn = db()) {
  return one(
    conn,
    `SELECT id, full_name AS fullName, email, phone, password_hash AS passwordHash, role,
            created_at AS createdAt, updated_at AS updatedAt
     FROM users WHERE phone = ?`,
    [phone],
  );
}

export async function findUserById(userId, conn = db()) {
  return one(
    conn,
    `SELECT id, full_name AS fullName, email, phone, password_hash AS passwordHash, role,
            created_at AS createdAt, updated_at AS updatedAt
     FROM users WHERE id = ?`,
    [userId],
  );
}

export async function createCustomerUser({ fullName, email, phone, passwordHash }, conn = db()) {
  const [result] = await conn.execute(
    `INSERT INTO users (full_name, email, phone, password_hash, role)
     VALUES (?, ?, ?, ?, 'CUSTOMER')`,
    [fullName, email, phone, passwordHash],
  );
  return findUserById(String(result.insertId), conn);
}

export async function updateUserProfile(userId, { fullName, phone }, conn = db()) {
  if (phone !== undefined) {
    await conn.execute('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [
      fullName,
      phone,
      userId,
    ]);
  } else {
    await conn.execute('UPDATE users SET full_name = ? WHERE id = ?', [fullName, userId]);
  }
  return findUserById(userId, conn);
}

export async function updateUserEmail(userId, email, conn = db()) {
  await conn.execute('UPDATE users SET email = ? WHERE id = ?', [email, userId]);
  return findUserById(userId, conn);
}

export async function updateUserPhone(userId, phone, conn = db()) {
  await conn.execute('UPDATE users SET phone = ? WHERE id = ?', [phone, userId]);
  return findUserById(userId, conn);
}

export async function updateUserPassword(userId, passwordHash, conn = db()) {
  await conn.execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);
}

export async function createSession(
  { sessionTokenHash, userId, csrfToken, expiresAt, userAgent, ipAddress },
  conn = db(),
) {
  await conn.execute(
    `INSERT INTO user_sessions
       (session_token_hash, user_id, csrf_token, expires_at, user_agent, ip_address)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [sessionTokenHash, userId, csrfToken, expiresAt, userAgent ?? null, ipAddress ?? null],
  );
}

export async function findActiveSession(sessionTokenHash, conn = db()) {
  return one(
    conn,
    `SELECT s.session_token_hash AS sessionTokenHash,
            s.csrf_token AS csrfToken,
            s.expires_at AS expiresAt,
            u.id,
            u.full_name AS fullName,
            u.email,
            u.phone,
            u.role
     FROM user_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.session_token_hash = ? AND s.expires_at > UTC_TIMESTAMP()`,
    [sessionTokenHash],
  );
}

export async function deleteSessionByHash(sessionTokenHash, conn = db()) {
  await conn.execute('DELETE FROM user_sessions WHERE session_token_hash = ?', [sessionTokenHash]);
}

export async function deleteAllUserSessions(userId, conn = db()) {
  await conn.execute('DELETE FROM user_sessions WHERE user_id = ?', [userId]);
}

export async function purgeExpiredSessions(conn = db()) {
  await conn.execute('DELETE FROM user_sessions WHERE expires_at <= UTC_TIMESTAMP()');
}
