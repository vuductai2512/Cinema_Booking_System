import 'dotenv/config';
import { db } from '../src/shared/mysql.js';

async function main() {
  const pool = db();
  try {
    const [info] = await pool.query(
      'SELECT DATABASE() AS dbName, VERSION() AS version, UTC_TIMESTAMP() AS serverNow',
    );
    console.log('Connected to MySQL:', info[0]);

    const [tables] = await pool.query('SHOW TABLES');
    console.log('Existing tables:', tables.map((r) => Object.values(r)[0]).join(', '));

    await pool.query(`
      ALTER TABLE users MODIFY COLUMN email VARCHAR(254) NULL
    `);
    try {
      await pool.query(`ALTER TABLE users ADD UNIQUE KEY uq_users_phone (phone)`);
    } catch (err) {
      if (err.code !== 'ER_DUP_KEYNAME') throw err;
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        session_token_hash CHAR(64) PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        csrf_token CHAR(64) NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        user_agent VARCHAR(255) NULL,
        ip_address VARCHAR(45) NULL,
        KEY ix_user_sessions_user (user_id),
        KEY ix_user_sessions_expires (expires_at),
        CONSTRAINT fk_user_sessions_user
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    await pool.query(`
      INSERT INTO users (full_name, email, phone, password_hash, role)
      VALUES
        (
          'Nhân viên quản trị TaCine',
          'staff@tacine.vn',
          '0901000001',
          'scrypt:60f3fdbf1b4d46ca43da86d6ba8102d0:57bd62fdf23f43b23d6991075e744d4af52b2bb1b8de7700d9d17c1d6b8fe431dd00c8c3cb3ea6ba094d397aad9a185cf1a0c6c811bce60e03d5dab9389ca3b1',
          'STAFF'
        ),
        (
          'Nguyễn Minh Anh',
          'khach1@tacine.vn',
          '0901000002',
          'scrypt:7533c6455dc2ed429d44829975dcda51:0197d9001e91ced66507a9fc3c11173f3f79d892986a64402c918192ec37e8166734d4ef3190a358da7c24c31798d0ca687d95bcfaa5f8192006f5ddfd6e0c59',
          'CUSTOMER'
        ),
        (
          'Trần Quốc Bảo',
          'khach2@tacine.vn',
          '0901000003',
          'scrypt:ce6e9a7675d50ca2c988ee95c4349b85:763cdc2ffca64bdbdb0a8b4f8b2f69f036fc7658db49c4d888984555b612c8232993ef8c1b97d6576eeb4ed1a3d19761b8392abe35c793d202120b1279ee0d5d',
          'CUSTOMER'
        )
      ON DUPLICATE KEY UPDATE id = id
    `);

    const [counts] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM user_sessions) AS userSessions,
        (SELECT COUNT(*) FROM cinemas) AS cinemas,
        (SELECT COUNT(*) FROM movies) AS movies,
        (SELECT COUNT(*) FROM showtimes) AS showtimes
    `);
    console.log('M1 setup OK! Table counts:', counts[0]);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Setup failed:', err.code || err.name, err.message);
  process.exitCode = 1;
});
