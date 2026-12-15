# M2: Khám phá phim, cơ sở và lịch chiếu

Người phụ trách: TV1. Trạng thái: đã hoàn thiện đầy đủ backend + frontend.

## Phạm vi đã hoàn thành

### Backend (`backend/src/modules/discovery/`)
- `GET /api/genres` — danh sách thể loại.
- `GET /api/cinemas` & `GET /api/cinemas/:id` — danh sách và chi tiết cơ sở công khai kèm danh sách phòng.
- `GET /api/movies` — tìm kiếm tên phim (`search`), lọc kết hợp `genreId`, `cinemaId`, `date` (chỉ trả phim có ít nhất 1 suất chưa bắt đầu tại đúng cơ sở và ngày đã chọn) kèm phân trang (`meta: { page, pageSize, total }`).
- `GET /api/movies/:id` — chi tiết phim theo `id` hoặc `code`.
- `GET /api/movies/:id/showtimes?date=...&cinemaId=...` — chỉ trả suất chưa bắt đầu (`start_time > UTC_TIMESTAMP()`), kèm thông tin cơ sở (`id, code, name, address`), phòng (`id, code, name`), giá `STANDARD`/`VIP`, số ghế trống và cờ `soldOut`.
- `GET /api/discovery/showtimes/:id` — kiểm tra trạng thái suất chiếu (đã bắt đầu / hết ghế) khi mở link trực tiếp hoặc sau khi đăng nhập redirect.

### Frontend (`frontend/src/modules/discovery/`)
- Trang chủ TaCine (`/`) và trang danh sách phim (`/movies`) có bộ lọc kết hợp theo tên phim, thể loại, cơ sở, ngày chiếu và phân trang, giữ lại bộ lọc qua URL query params.
- Modal chi tiết phim hiển thị thông tin phim, trailer, chọn cơ sở, địa chỉ, giờ bắt đầu–kết thúc theo giờ Việt Nam, giá thường/VIP, số ghế trống / nhãn `Hết ghế` (khóa nút đặt).
- Tự cập nhật lịch chiếu định kỳ và khi người dùng quay lại tab (`visibilitychange` / `focus`).
- Bấm **Chọn ghế**: kiểm tra đăng nhập (nếu Guest thì chuyển `/login?redirect=...`, đăng nhập xong kiểm tra lại suất rồi mới sang `/booking?showtimeId=...`).
