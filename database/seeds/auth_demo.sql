USE cinema_local;
SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- Dữ liệu tài khoản mẫu phục vụ phát triển và kiểm thử cục bộ (KHÔNG dùng cho production).
-- Mật khẩu được băm bằng scrypt (định dạng scrypt:<salt_hex>:<hash_hex>):
--   staff@tacine.vn  / Staff@123456   (STAFF)
--   khach1@tacine.vn / Customer@123   (CUSTOMER)
--   khach2@tacine.vn / Customer@123   (CUSTOMER)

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
ON DUPLICATE KEY UPDATE
  id = id;
