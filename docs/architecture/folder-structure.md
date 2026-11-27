# Cấu trúc thư mục

```text
frontend/
  src/
    app/                 # cấu hình app và ghép route: TV2
    shared/              # API client, UI, style dùng chung
    modules/
      auth/              # M1: TV1
      discovery/         # M2: TV1
      cinema/            # M3: TV2
      booking/           # M4: TV3
      payment-ticket/    # M5: TV3
      reports/           # M6: TV2
backend/
  src/
    config/              # env/database: TV2
    shared/              # middleware, lỗi, hạ tầng chung
    modules/             # sáu module tương ứng frontend
    app.js               # ghép router; đã nối sẵn
    server.js            # khởi động server
  scripts/
  storage/uploads/       # file runtime, không commit
database/
  migrations/            # mỗi migration một file độc lập
  seeds/                 # dữ liệu demo giả
docs/
  architecture/
  contracts/             # API + quy tắc liên module
  modules/               # tài liệu riêng từng module
.github/
  workflows/
  pull_request_template.md
```

## Trong mỗi module frontend

pages/ chứa trang; components/ chứa UI riêng; api/ chứa lời gọi API; hooks/ chứa hook; routes.jsx khai báo các route của module; README.md ghi phạm vi. Thêm file mới ngay trong module, không gom mọi trang vào một pages/ chung.

## Trong mỗi module backend

routes.js nối endpoint; controllers/ đọc request/trả response; validators/ kiểm tra input; services/ xử lý nghiệp vụ/giao dịch; repositories/ truy cập MySQL; tests/ kiểm thử nghiệp vụ khi có triển khai.

Router từng module đã được nối ở app.js dưới /api. Vì vậy các module tự định nghĩa đường dẫn đầy đủ như /auth/login hoặc /staff/movies, không cần cùng sửa app.js. Riêng discovery sở hữu GET /movies, cinema sở hữu /staff/movies.

## Luật tách file

- Không tạo một controllers.js hoặc styles.css chứa toàn bộ dự án.
- Không import trực tiếp repository riêng của module khác. Dùng service công khai với hợp đồng đã thống nhất; giao dịch M4/M5 dùng chung connection/transaction khi cần.
- Chưa có công cụ database trong bộ khung. TV2 chọn công cụ migration, viết lệnh chạy và cập nhật database/README.md trước khi cả nhóm dùng schema.
- Không tự tạo biến thể của shared component trong ba module nếu đã có API thống nhất; cũng không chuyển mọi component lên shared khi chỉ dùng một nơi.
