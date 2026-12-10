# M2 Trang chủ và khám phá phim

Người phụ trách module: TV1. Đã có giao diện frontend; chưa nối API thật.

## Thiết kế

Giao diện TaCine dùng nền tối với ánh sáng xanh và cam đào. Banner đầu trang tự chuyển giữa phim, combo bắp nước và ưu đãi. Bố cục của module nằm trong `HomePage.module.css`; font được nạp từ thư mục `frontend/public/fonts`.

## Chạy trên Windows

Chạy BAT_DAU_TRANG_CHU.cmd ở gốc, hoặc mở terminal trong frontend rồi chạy npm ci và npm run dev. Xem http://127.0.0.1:5173/. Các ảnh đã tải về public/images.

## Các chức năng đã làm

- Trang chủ `/` giới thiệu ba phim nổi bật và có nút xem tất cả phim đang chiếu. Trang `/movies` hiển thị danh mục đang chiếu; `/movies?status=soon` mở danh mục sắp chiếu.
- Điều hướng đến lịch chiếu, danh sách phim và hệ thống rạp.
- Chọn cơ sở Trung Tâm/Riverside, phim và ngày chiếu.
- Tìm theo tên phim và chuyển giữa hai danh mục. Dữ liệu mẫu ngày 10/12/2026 có 6 phim đang chiếu và 4 phim sắp chiếu.
- Hộp thoại chi tiết, đổi cơ sở/ngày, chọn suất và giá theo cơ sở.
- Đổi cơ sở/ngày bỏ suất đã chọn. Không cho chọn suất đã bắt đầu, cập nhật thời gian mỗi 30 giây và kiểm tra lại khi bấm tiếp tục.
- Hộp thoại dùng dialog native, hỗ trợ Escape, focus và ngăn cuộn trang phía sau.
- Nút Chọn ghế chuyển đến /booking?showtimeId=demo-... để bàn giao cho M4.

## Giới hạn khi ghép module

Chưa tạo đơn thật, giữ ghế hoặc thanh toán. showtimeId có prefix demo- không phải ID database. M4 không được gửi ID demo lên API production; khi ghép thật phải thay nguồn dữ liệu trước. /login và /booking vẫn là trang khởi tạo của nhóm; không giả lập đăng nhập hoặc đặt vé thành công.

## Các file chính

- frontend/src/modules/discovery/pages/HomePage.jsx: layout và trạng thái.
- frontend/src/modules/discovery/pages/HomePage.module.css: theme và bố cục.
- frontend/src/modules/discovery/data/demo-cinema.js: dữ liệu mẫu, suất theo cơ sở/ngày.
- frontend/src/modules/discovery/components/Modal.jsx: hộp thoại trong M2.
- frontend/src/modules/discovery/components/Icon.jsx: icon SVG nội bộ.
- frontend/src/modules/discovery/routes.jsx: route M2.
- frontend/src/app/App.jsx: ghép module, tách layout trang chủ với các placeholder.

## Ghép API sau này

Thay fixture bằng GET /api/cinemas, GET /api/movies, GET /api/movies/:id/showtimes?cinemaId=...&date=.... Giữ state cơ sở/ngày, nhưng dùng ID thật và giá/trạng thái từ server. Backend kiểm tra lại suất, quyền và ghế trong M4; kiểm tra trên trình duyệt chỉ hỗ trợ trải nghiệm.

## Kiểm tra

Đã build frontend, kiểm tra trực tiếp: chuyển tab; tìm không có kết quả; lịch theo cơ sở; chọn suất; đổi cơ sở bỏ lựa chọn cũ; URL bàn giao M4; ảnh local tải được. Desktop là phạm vi ưu tiên theo yêu cầu người dùng. Có breakpoint CSS cơ bản, chưa coi các luồng mobile là phạm vi cần hoàn thiện.

Hợp đồng chung: ../contracts/api-contracts.md và ../contracts/domain-rules.md. Các module còn lại chưa được triển khai thêm trong lần thay đổi này.
