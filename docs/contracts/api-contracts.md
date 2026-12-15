# Hợp đồng API v0.1 — chốt trước khi triển khai

Các API quản trị, báo cáo và đọc lịch chiếu đã được triển khai. Xem [bàn giao Thành viên 2](../modules/tv2-cinema-reports.md). Prefix /api; request/response JSON camelCase, thời gian ISO 8601 UTC (kèm Z), hiển thị Asia/Ho_Chi_Minh. Tiền VND là số nguyên, server xác định; ID JSON thống nhất dùng chuỗi.

## Quyền sở hữu endpoint

| Module         | Endpoint dự kiến                                                                                                                                                  |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| auth           | POST /auth/register, /auth/login, /auth/logout; GET /auth/session, /auth/me; PATCH /me; POST /me/change-password                                                  |
| discovery      | GET /genres, /cinemas, /cinemas/:id, /movies, /movies/:id, /movies/:id/showtimes, /discovery/showtimes/:id                                                        |
| cinema         | GET/POST /staff/movies, /staff/rooms, /staff/showtimes; PATCH các tài nguyên /:id; PUT /staff/rooms/:id/seats                                                     |
| booking        | GET /showtimes/:id/seats; POST /bookings; GET /me/bookings/:code; POST /me/bookings/:code/cancel                                                                  |
| payment-ticket | POST /me/bookings/:code/mock-payments; GET /me/bookings; GET /me/tickets/:code; GET /staff/bookings; GET /staff/tickets/:code; POST /staff/tickets/:code/check-in |
| reports        | GET /staff/reports/summary, /revenue, /occupancy, /showtimes                                                                                                      |

Không khai báo cùng một method + path ở hai module. Không thêm endpoint vào app.js; thêm trong routes.js module.

## Request giữ ghế

Header Idempotency-Key: chuỗi ngẫu nhiên duy nhất cho một thao tác; gửi lại thao tác dùng lại khóa đó. Key gắn với user và loại thao tác; cùng key nhưng payload khác trả 409.

```json
{ "showtimeId": "12", "seatIds": ["35", "36"] }
```

seatIds là ID ghế gốc seats.id. Server tìm showtime_seats theo showtimeId + seatId và kiểm tra đúng phòng. Không gửi giá hoặc userId từ client.

```json
{
  "data": {
    "bookingCode": "BK-example",
    "status": "PENDING_PAYMENT",
    "totalAmount": 180000,
    "expiresAt": "2026-12-01T11:05:00.000Z",
    "serverNow": "2026-12-01T11:00:00.000Z"
  }
}
```

## Request thanh toán giả lập

POST /me/bookings/:code/mock-payments, dùng Idempotency-Key cho từng lần thử. Giao diện gửi `{"paymentMethod":"MOMO"}` với MOMO, VNPAY hoặc CARD. Mặc định mô phỏng thành công. API vẫn nhận `result` là SUCCESS hoặc FAILED để kiểm thử. Chạy migration 20261215020000_payment_method.sql một lần trên database mới. Hóa đơn mới có tiền tố HN và 12 chữ số. Mã vé mới có 16 chữ số, truyền dưới dạng chuỗi. Đây là endpoint mô phỏng, không phải xác nhận từ cổng thanh toán thật. Server vẫn kiểm tra chủ đơn, thời hạn và ghế trong giao dịch; không tin amount từ client.

## Cấu trúc chung

Thành công: { "data": ... }; danh sách phân trang thêm meta: { page, pageSize, total }.
Lỗi: { "error": { "code": "SEAT_UNAVAILABLE", "message": "Ghế vừa được giữ hoặc bán.", "details": { "seatCodes": ["B3"] } } }.

400: input sai; 401: chưa đăng nhập; 403: thiếu quyền; 404: không tìm thấy/không được xem tài nguyên cá nhân; 409: xung đột ghế/trạng thái; 500: lỗi nội bộ, không trả stack/SQL/secret.

## Đổi hợp đồng

Ghi thay đổi vào tài liệu này cùng PR; báo cho bên sử dụng trước khi merge. Khi triển khai M1, dùng session cookie HttpOnly, kiểm tra quyền server-side, CSRF cho thao tác thay đổi dữ liệu; frontend gọi fetch với credentials: include. Không tự trộn thêm JWT ở module khác.
