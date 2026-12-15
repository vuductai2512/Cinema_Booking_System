# TaCine · Bàn giao Thành viên 2

## Chạy trên máy mới

1. Cài Node.js và MySQL 8.0. Chạy migration và seed theo [hướng dẫn MySQL](../../database/README.md).
2. Chạy `npm ci` trong `backend` và `frontend`. Sao chép từng `.env.example` thành `.env`. Điền các biến MySQL ở backend. Tài khoản ứng dụng cần có quyền SELECT, INSERT, UPDATE, DELETE trên `cinema_local`. Nếu MySQL dùng `caching_sha2_password`, điền `DB_SERVER_PUBLIC_KEY_PATH` trỏ đến `public_key.pem` của MySQL, hoặc cấu hình `DB_TLS_CA_PATH` với CA của máy chủ.
3. Nếu M1 chưa được ghép, điền `DEMO_STAFF_EMAIL` và `DEMO_STAFF_PASSWORD` trong `backend/.env`. Chọn email chưa có trong database và mật khẩu ít nhất 12 ký tự. API tạo tài khoản nhân viên với mật khẩu băm khi đăng nhập demo lần đầu. Phiên demo chỉ chạy trên loopback và bị tắt khi `NODE_ENV=production`. Khi ghép M1, cung cấp `req.user` hoặc `req.session.user` gồm `id`, `fullName`, `role` và bỏ cấu hình demo.
4. Chạy `npm run dev` trong hai thư mục. Dùng cùng hostname ở frontend và API, ví dụ `127.0.0.1`. Mở [quản lý rạp](http://127.0.0.1:5173/staff/cinema) và [thống kê](http://127.0.0.1:5173/staff/reports).
5. Nếu seed đã cũ, chạy lại để tạo lịch tương lai. Tab **Suất chiếu** ghi ID, cơ sở, phòng, giờ và số ghế của từng suất để TV3 thử luồng đặt vé.

## Kiểm thử tự động

Trong thư mục `backend`, dùng một tiến trình với biến môi trường `DB_HOST=127.0.0.1`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` và tùy chọn khóa hoặc CA như trên. Chạy `npm run test:tv2`. Lệnh đọc biến môi trường của tiến trình, không tự nạp `.env` của ứng dụng. Nếu đã chuẩn bị `.env.test` riêng cho kiểm thử, có thể dùng `node --env-file=.env.test scripts/test-tv2.js`.

Dùng MySQL 8 cục bộ dành cho kiểm thử. Tài khoản kiểm thử cần quyền tạo, sửa bảng, đọc ghi và xóa schema thử nghiệm. Chương trình tạo schema `tacine_test_<mã ngẫu nhiên>`, chạy migration, seed hai lần, kiểm tra API và dọn đúng schema vừa tạo. Giữ nguyên quyền giới hạn cho tài khoản chạy ứng dụng.

Xem [kịch bản M3 và truy vấn lấy ID cho TV3](cinema.md) và [kịch bản đối chiếu M6](reports.md).

## M3 · Sơ đồ và quy tắc

```mermaid
erDiagram
    CINEMAS ||--o{ ROOMS : contains
    ROOMS ||--o{ SEATS : defines
    ROOMS ||--o{ SHOWTIMES : schedules
    GENRES ||--o{ MOVIES : classifies
    MOVIES ||--o{ MOVIE_GENRES : tagged
    GENRES ||--o{ MOVIE_GENRES : categorizes
    MOVIES ||--o{ SHOWTIMES : plays
    USERS o|--o{ SHOWTIMES : creates
    USERS ||--o{ BOOKINGS : places
    BOOKINGS o|--o{ SHOWTIME_SEATS : reserves
    BOOKINGS ||--o{ PAYMENTS : attempts
    BOOKINGS ||--o| TICKETS : issues
    USERS o|--o{ TICKETS : checks_in
    SHOWTIMES ||--o{ SHOWTIME_SEATS : snapshots
    SEATS ||--o{ SHOWTIME_SEATS : maps
    SHOWTIMES ||--o{ BOOKINGS : accepts
    BOOKINGS ||--o{ BOOKING_ITEMS : includes
    SHOWTIME_SEATS ||--o{ BOOKING_ITEMS : referenced_by
```

Nhân viên thêm hoặc sửa phim và phòng. Với phòng chưa có suất, sinh sơ đồ nháp theo số hàng, ghế mỗi hàng và số hàng VIP. Bấm từng ghế để đổi loại rồi lưu. Mã phòng duy nhất trong cơ sở. Mã ghế và vị trí duy nhất trong phòng.

Khi lưu suất, backend khóa phim và phòng trong giao dịch, tính giờ kết thúc, kiểm tra khoảng giờ giao nhau và tạo bản ghi ghế cho suất theo giá từng loại. Hai suất liền kề được phép. Suất đã bắt đầu hoặc đã có đơn giao dịch được khóa thay đổi.

Trang phim gọi `GET /api/movies/:id/showtimes?cinemaId=...&date=...`, ẩn suất đã bắt đầu và truyền `showtimeId` thật sang `/booking`. Khi chỉ chạy frontend, trang hiển thị dữ liệu mẫu. Chọn ghế và thanh toán đầu cuối cần M4/M5 của TV3.

## M6 · Kiểm tra báo cáo

- Chọn khoảng ngày chiếu, phim và cơ sở. CSV sử dụng cùng bộ lọc với bảng.
- Giữ hai ghế và chưa thanh toán. Vé bán và doanh thu giữ nguyên.
- Với suất 40 ghế, xác nhận đơn có ghế thường 90.000 ₫ và ghế VIP 105.000 ₫. Kết quả phải có 2 vé, doanh thu 195.000 ₫ và lấp đầy 5%.
- Mỗi dòng `booking_items` của đơn `CONFIRMED` là một vé. Doanh thu cộng giá chốt trên từng dòng. Lấp đầy tổng hợp lấy tổng vé chia tổng sức chứa theo ngày chiếu.

## API dùng chung

- `GET /api/staff/cinema/options` lấy cơ sở và thể loại.
- Các đường dẫn `/api/staff/movies`, `/api/staff/rooms`, `/api/staff/showtimes` hỗ trợ GET, POST và PATCH theo ID. `GET/PUT /api/staff/rooms/:id/seats` đọc hoặc lưu `{ seats }` gồm `seatCode`, `rowLabel`, `seatNumber`, `seatType`, `positionRow`, `positionColumn`.
- POST/PATCH suất nhận `movieId`, `roomId`, `startTime` ISO UTC, `standardPrice`, `vipPrice`.
- `/api/staff/reports/summary` trả `summary`, `days`, `showtimes` và khoảng ngày. Các đường dẫn `revenue`, `occupancy` và `showtimes` dùng cùng bộ lọc `from`, `to`, `movieId`, `cinemaId`.
