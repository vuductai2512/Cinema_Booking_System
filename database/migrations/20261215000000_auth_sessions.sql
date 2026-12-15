USE cinema_local;
SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- M1: Bảng lưu phiên đăng nhập phía máy chủ (session cookie HttpOnly + chống CSRF).
-- Có cột user_id để thu hồi toàn bộ phiên cũ khi người dùng đổi mật khẩu.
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
) ENGINE=InnoDB;
