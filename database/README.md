# Database và migration

TV2 điều phối schema. Bộ khung chưa có MySQL driver/ORM hoặc migration runner; không có lệnh migrate chạy được ở thời điểm khởi tạo. TV2 chọn công cụ, cấu hình và cập nhật hướng dẫn này trước khi chạy database chung.

## Các bảng dự kiến

users, session (theo thư viện auth), genres, movies, rooms, seats, showtimes, showtime_seats, bookings, booking_items, payments, tickets. Chi tiết nghiệp vụ xem docs/contracts/domain-rules.md và đặc tả module.

## Quy ước file

- Migrations: YYYYMMDDHHmmss_module_description.sql, ví dụ 20261127090000_cinema_create_rooms.sql. Dùng timestamp UTC; trước merge kiểm tra không trùng tên.
- Mỗi thay đổi schema tạo một file mới; không cùng sửa một schema.sql khổng lồ.
- Không sửa migration đã merge hoặc đã áp dụng trên database dùng chung; tạo migration sửa tiếp.
- TV1 viết migration auth; TV2 viết cinema; TV3 viết booking/payment. TV2 review thứ tự phụ thuộc trước merge.
- Bảng/cột snake_case; đặt tên foreign key/index có nghĩa. Giá VND dùng số nguyên hoặc DECIMAL không phần lẻ, không FLOAT.
- Mỗi máy một database local. Không dùng chung database dev để tự ý DROP/reset dữ liệu của nhau.
- Seeds: tạo file riêng theo module; chạy theo thứ tự phụ thuộc, chỉ dùng dữ liệu giả. Không dùng migration để nạp dump toàn bộ máy cá nhân.
- Không commit mật khẩu DB thật, file dump chứa dữ liệu thật hoặc upload runtime.

## Hướng dẫn cần bổ sung khi triển khai

Tên database, tạo user local, lệnh migrate/status/seed, thứ tự chạy, xử lý nâng schema đang có dữ liệu, cách rollback nếu công cụ hỗ trợ. Chạy migration sạch và nâng cấp từ commit trước trong PR schema.
