# Database MySQL

Database `cinema_local` dùng MySQL 8.0 và InnoDB. Mỗi thành viên dùng một database trên máy của mình.

## Cài dữ liệu mẫu

Trong MySQL Workbench, kết nối bằng tài khoản MySQL có quyền tạo database và chạy các file theo thứ tự.

1. [Schema ban đầu](migrations/20261204000000_core_initial.sql) tạo database và 12 bảng.
2. [Migration thông tin phim](migrations/20261210000000_movie_metadata.sql) thêm phân loại tuổi, đạo diễn, diễn viên, banner, trailer, nguồn thông tin và bảng liên kết phim với nhiều thể loại. Chạy migration này một lần trên mỗi database. Cột `movies.genre_id` vẫn là thể loại chính.
3. [Migration phiên đăng nhập M1](migrations/20261215000000_auth_sessions.sql) thêm bảng `user_sessions` để lưu session phía máy chủ, hỗ trợ CSRF token và thu hồi toàn bộ phiên cũ theo `user_id` khi đổi mật khẩu.
4. [Dữ liệu mẫu rạp & lịch chiếu](seeds/local_demo.sql) thêm 2 cơ sở, 4 phòng, 160 ghế và 10 phim thật tương ứng danh mục frontend ngày 10/12/2026. Seed tạo lịch mô phỏng cho 6 phim trong 5 ngày tính từ ngày chạy theo giờ Việt Nam, tối đa 100 suất với phòng trống. Bốn phim thuộc nhóm sắp chiếu trong bản danh mục chỉ có thông tin phim. Nguồn poster, banner và thông tin phim được ghi trong [danh sách nguồn](../frontend/public/images/SOURCES.md).
5. [Dữ liệu tài khoản mẫu M1](seeds/auth_demo.sql) thêm 1 tài khoản `STAFF` (`staff@tacine.vn` / `Staff@123456`) và 2 tài khoản `CUSTOMER` (`khach1@tacine.vn`, `khach2@tacine.vn` / `Customer@123`) với mật khẩu băm `scrypt` để kiểm thử cục bộ.

Nếu đã dùng database cũ, chạy các migration còn thiếu rồi chạy lại seed. Seed có thể chạy lại và giữ bản ghi đã có. Các mã phim cũ, suất chiếu và đơn vé vẫn tra cứu được.

Có thể chạy bằng PowerShell tại thư mục gốc dự án. Thay `root` nếu dùng tài khoản khác. MySQL tự hỏi mật khẩu.

```powershell
mysql --user=root --password --default-character-set=utf8mb4 --execute="source database/migrations/20261204000000_core_initial.sql"
mysql --user=root --password --default-character-set=utf8mb4 --execute="source database/migrations/20261210000000_movie_metadata.sql"
mysql --user=root --password --default-character-set=utf8mb4 --execute="source database/migrations/20261215000000_auth_sessions.sql"
mysql --user=root --password --default-character-set=utf8mb4 --execute="source database/seeds/local_demo.sql"
mysql --user=root --password --default-character-set=utf8mb4 --execute="source database/seeds/auth_demo.sql"
```

Suất chiếu và thời gian giao dịch lưu theo UTC. Khi backend kết nối MySQL, đặt múi giờ kết nối thành `+00:00` và chuyển giờ khi hiển thị. Phòng được định danh bằng ID. Mã `P1` chỉ duy nhất trong từng cơ sở. Schema ràng buộc ghế thuộc đúng phòng và suất, một thanh toán thành công mỗi đơn và một vé mỗi đơn.

Backend dùng `cinema_local` cho `DB_NAME`. Cấu hình `DB_HOST`, `DB_PORT`, `DB_USER` và `DB_PASSWORD` trong `backend/.env`. Module xác thực sẽ tạo tài khoản bằng mật khẩu đã băm và thêm nơi lưu session phù hợp thư viện. Giữ ghế, thu hồi lượt giữ hết hạn và kiểm tra lịch chồng lấn cần chạy trong transaction ở backend. Trước khi tạo một đơn chờ mới cho cùng khách và suất, chuyển đơn chờ đã hết hạn sang `EXPIRED`.

Tạo migration mới khi đổi schema. Dùng tên `YYYYMMDDHHMMSS_module_description.sql` và giữ các migration đã chạy. Chỉ dùng seed này cho môi trường phát triển.
