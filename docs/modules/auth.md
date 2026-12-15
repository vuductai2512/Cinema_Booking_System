# M1: Tài khoản, xác thực và quản lý hồ sơ

Người phụ trách: TV1. Trạng thái: đã triển khai đầy đủ backend + frontend + migration.

## Phạm vi đã hoàn thành

### Backend (`backend/src/modules/auth/` & `backend/src/shared/middlewares/auth.js`)
- Session phía máy chủ lưu bảng `user_sessions` (`20261215000000_auth_sessions.sql`), cookie `HttpOnly` (`tacine_session`), mật khẩu băm `scrypt:<salt>:<hash>` đồng bộ với chuẩn TV2.
- Chống CSRF trên toàn bộ API thay đổi dữ liệu (`POST/PUT/PATCH/DELETE`): kiểm tra `Origin` + header `X-CSRF-Token` theo phiên.
- Middleware dùng chung bàn giao cho TV2 & TV3:
  - `attachSession` + `verifyCsrf` (đã gắn trong `backend/src/app.js`).
  - `requireAuth` (`401 SIGN_IN_REQUIRED`), `requireStaff` / `requireRole(...)` (`403 FORBIDDEN`), `getCurrentUser(req)` trả `req.user` (`{ id, fullName, email, phone, role }`).
- API:
  - `POST /api/auth/register` — đăng ký tài khoản mới (`role = CUSTOMER`, chuẩn hóa email, mật khẩu ≥ 8 ký tự).
  - `POST /api/auth/login` — đăng nhập, tạo session MySQL, trả hồ sơ & `csrfToken`.
  - `POST /api/auth/logout` — hủy session server, xóa cookie (không tự hủy đơn `PENDING_PAYMENT`).
  - `GET /api/auth/session` — kiểm tra trạng thái phiên cho frontend (không trả 401 cho Guest).
  - `GET /api/auth/me` — lấy hồ sơ từ phiên server (`401` nếu chưa đăng nhập).
  - `PATCH /api/me` — sửa họ tên, số điện thoại (chặn sửa `role` -> `403`, chặn sửa `email` -> `400`).
  - `POST /api/me/change-password` — xác minh mật khẩu hiện tại, đổi mật khẩu và thu hồi toàn bộ phiên cũ trong transaction.

### Frontend (`frontend/src/modules/auth/` & `frontend/src/shared/`)
- `AuthProvider` / `useAuth()` + tự động gắn `X-CSRF-Token` trong `frontend/src/shared/api/client.js`.
- `AppHeader` dùng chung theo vai trò (`Guest` / `CUSTOMER` / `STAFF`).
- Trang `/login` (hỗ trợ `?redirect=...` và kiểm tra lại suất chiếu trước khi vào `/booking`), `/register`, `/profile`, `/my-tickets` (nối API `GET /api/me/bookings` và `GET /api/me/tickets/:code` của TV3).

## Cách kiểm tra
- Chạy migration `20261215000000_auth_sessions.sql` và seed `database/seeds/auth_demo.sql`.
- Chạy `npm --prefix backend run check`, `npm --prefix frontend run build`, và kiểm thử tự động `npm --prefix backend run test:tv1`.
