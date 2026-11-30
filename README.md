# Cinema Management and Movie Ticket Booking System

Website quản lý rạp phim và đặt vé xem phim — bài tập cuối kỳ nhóm 3 người.

## Trạng thái hiện tại

Đã triển khai giao diện trang chủ CINEMA tại / và danh sách phim tại /movies, theo phong cách nền tối với ánh sáng xanh–cam. Có chọn cơ sở/ngày/phim, tìm tên phim, chuyển tab đang/sắp chiếu, xem chi tiết và chọn suất trong hộp thoại. Dữ liệu phim, cơ sở và suất đang là dữ liệu mẫu phía frontend. Các module khác vẫn là bộ khung; chưa có xác thực, kết nối MySQL, giữ ghế, thanh toán hay báo cáo thực tế. Xem [hướng dẫn trang chủ](docs/modules/discovery.md).

Trên Windows có thể chạy BAT_DAU_TRANG_CHU.cmd ở gốc dự án (cần Node.js 24/npm 11). Trang chủ không yêu cầu backend để xem bản demo.

## Công nghệ đã chốt cho bộ khung

- Node.js 24, npm 11; React + Vite; Express; dự kiến MySQL.
- JavaScript dùng ES modules; frontend dùng JSX và CSS Modules.
- Backend/frontend có package.json và package-lock.json riêng; không dùng lockfile ở gốc.
- Session phía máy chủ là phương án mặc định của bộ khung; TV1 bổ sung khi làm M1.

## Bắt đầu trên máy mới

1. Cài Git, Node.js 24 kèm npm 11. Cài MySQL khi bắt đầu phần database.
2. Clone repository rồi làm theo lệnh dưới đây.

```powershell
git clone https://github.com/vuductai2512/Cinema-Management-and-Movie-Ticket-Booking-System.git
cd Cinema-Management-and-Movie-Ticket-Booking-System
cd backend
npm ci
Copy-Item .env.example .env
npm run dev
```

Mở terminal thứ hai ở thư mục repository:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Frontend: http://localhost:5173 — backend health: http://localhost:3000/api/health.
Mẫu biến môi trường chưa có bí mật thật. Bổ sung tên biến mới vào .env.example; không commit .env.

## Phân công

| Người | Module                        | Thư mục làm chính                                                                         |
| ----- | ----------------------------- | ----------------------------------------------------------------------------------------- |
| TV1   | M1 Auth, M2 Discovery         | frontend/src/modules/auth, discovery; backend/src/modules/auth, discovery                 |
| TV2   | M3 Cinema, M6 Reports         | frontend/src/modules/cinema, reports; backend/src/modules/cinema, reports                 |
| TV3   | M4 Booking, M5 Payment/Ticket | frontend/src/modules/booking, payment-ticket; backend/src/modules/booking, payment-ticket |

TV1 phụ trách UI dùng chung và hợp đồng xác thực. TV2 phụ trách tích hợp router, database, cấu hình và dependencies. TV3 phụ trách tính nhất quán giao dịch giữ ghế/thanh toán. Các trách nhiệm này là quy ước phối hợp, chưa được GitHub tự cưỡng chế.

## Tài liệu cần đọc trước khi code

1. [Quy trình Git](CONTRIBUTING.md).
2. [Sơ đồ thư mục và người phụ trách](docs/architecture/folder-structure.md).
3. [API và ranh giới module](docs/contracts/api-contracts.md).
4. [Trạng thái và giao dịch](docs/contracts/domain-rules.md).
5. [Database và migration](database/README.md).
6. [Checklist thiết lập GitHub](docs/github-setup.md).

## Kiểm tra trước khi mở pull request

```powershell
npm --prefix frontend run build
npm --prefix backend run check
git diff --check
git status --short
```

Sau khi có chức năng thực tế, người làm bổ sung kiểm thử nghiệp vụ tương ứng; build/syntax check không thay thế kiểm thử nghiệp vụ.

## Luồng làm việc

main → nhánh tính năng riêng → pull request → một thành viên khác review → merge → mọi người cập nhật main.
Không làm trực tiếp trên main, không dùng chung nhánh tính năng, không force-push main. Xem lệnh cụ thể trong CONTRIBUTING.md.
