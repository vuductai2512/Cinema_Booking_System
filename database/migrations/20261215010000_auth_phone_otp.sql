USE cinema_local;
SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- M1: Cho phép đăng ký không bắt buộc email (email NULL được phép trên UNIQUE)
-- và ràng buộc số điện thoại duy nhất cho luồng xác thực OTP qua SĐT.
ALTER TABLE users
  MODIFY COLUMN email VARCHAR(254) NULL;

ALTER TABLE users
  ADD UNIQUE KEY uq_users_phone (phone);
