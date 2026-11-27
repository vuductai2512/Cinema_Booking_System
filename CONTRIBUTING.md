# Quy trình làm việc nhóm

## 1. Nguyên tắc

- main là phiên bản tích hợp phải chạy được. Mỗi đầu việc dùng một nhánh ngắn hạn, không tạo ba nhánh cá nhân tồn tại suốt dự án.
- Mỗi pull request tập trung một chức năng. Không format toàn dự án trong PR nghiệp vụ.
- Thành viên làm trong module của mình. Nếu cần sửa module người khác, trao đổi và tách PR rõ ràng.
- Quy ước giúp giảm conflict, không bảo đảm mọi lần pull/push đều không có conflict.

## 2. Bắt đầu đầu việc mới

Chạy từ thư mục gốc, khi git status cho thấy không còn thay đổi chưa lưu:

```powershell
git switch main
git pull --ff-only origin main
git switch -c feature/tv1-auth-login
```

Ví dụ: feature/tv2-showtime-validation, feature/tv3-seat-hold, fix/tv3-payment-expiry, docs/tv1-auth-guide.
Mỗi người dùng nhánh riêng cho từng việc; không cùng đẩy vào một nhánh feature.

## 3. Lưu và đẩy công việc

Chỉ stage các file thuộc công việc, kiểm tra kỹ trước commit:

```powershell
git status --short
git add frontend/src/modules/auth backend/src/modules/auth docs/modules/auth.md
git diff --cached
git commit -m "feat(auth): add email login"
git push -u origin feature/tv1-auth-login
```

Không dùng git add . một cách máy móc; không commit .env, node_modules, dist, dữ liệu cá nhân, bản backup database hoặc file IDE riêng.

## 4. Cập nhật main vào nhánh đang làm

Commit công việc đang làm trước. Sau đó:

```powershell
git fetch origin
git merge origin/main
```

Không chạy git pull thiếu tên remote/nhánh khi chưa hiểu tracking hiện tại. Quy trình mặc định dùng merge, không rebase nhánh đã chia sẻ và không cần force-push.

Nếu có conflict:

1. Chạy git status, xem các file xung đột.
2. Trao đổi với người phụ trách file; ghép đúng logic và xóa các dấu <<<<<<<, =======, >>>>>>>.
3. Chạy lại kiểm tra, git add đúng file rồi git commit để hoàn thành merge.
4. Nếu chưa biết xử lý và merge còn dang dở, có thể git merge --abort rồi nhờ người phụ trách cùng xem. Không chọn toàn bộ ours/theirs chỉ để hết lỗi.
5. git push để cập nhật PR.

## 5. Pull request và merge

- Trên GitHub: New pull request, base = main, compare = nhánh tính năng.
- Điền mô tả, cách thử và các file dùng chung đã sửa theo mẫu.
- Một thành viên khác review; CI phải qua. Nhóm thống nhất dùng squash merge trên GitHub.
- Nếu cần sửa shared/database, mời người phụ trách cùng review trong PR đó.
- Khi main thay đổi nhiều, merge origin/main vào nhánh rồi thử lại trước khi merge PR.

Sau khi PR được merge, khi working tree sạch:

```powershell
git switch main
git pull --ff-only origin main
npm --prefix frontend ci
npm --prefix backend ci
```

Nếu chỉ thay code, không bắt buộc npm ci mỗi lần. Chạy lại khi package-lock.json thay đổi; chạy migration khi có migration mới và đã có công cụ thực thi. Không reset database có dữ liệu cần giữ.

## 6. Các file dễ conflict

| File/nhóm                                          | Người điều phối             | Cách sửa                                                           |
| -------------------------------------------------- | --------------------------- | ------------------------------------------------------------------ |
| frontend/src/app/*, backend/src/app.js, server.js  | TV2                         | Router module đã nối sẵn; sửa route riêng trong module             |
| frontend/src/shared/*                              | TV1                         | Chỉ tách UI thật sự dùng chung; tránh đổi API component đột ngột   |
| backend/src/shared/*                               | TV2; middleware auth do TV1 | Thống nhất interface trước khi thay đổi                            |
| package.json, package-lock.json, cấu hình build/CI | TV2                         | Gom yêu cầu dependency; cập nhật package và lock cùng PR           |
| database/migrations/*                              | TV2 điều phối               | Mỗi thay đổi tạo file mới; không sửa migration đã merge/chạy chung |
| docs/contracts/*                                   | Cả nhóm, TV2 tổng hợp       | Chốt hợp đồng trước khi đổi field hoặc endpoint                    |
| README.md, CONTRIBUTING.md                         | TV2                         | Tài liệu module viết trong docs/modules, tránh cùng sửa README     |

Người điều phối có thể nhờ người khác thực hiện; đây là cách tránh sửa trùng chứ không khóa quyền góp code.

## 7. Dependencies và lockfile

- Dùng npm, không trộn yarn.lock/pnpm-lock.yaml.
- Máy mới dùng npm ci, không dùng npm install để đồng bộ hàng ngày.
- Thêm thư viện bằng npm install trong đúng frontend hoặc backend; commit cả package.json và package-lock.json của thư mục đó.
- Không gộp thủ công các đoạn lockfile conflict. Thống nhất package.json trước, để người điều phối tái tạo lock bằng npm install, xem diff rồi npm ci/build lại.
- Không xóa lockfile chỉ để bỏ conflict, không sửa version hàng loạt ngoài phạm vi PR.

## 8. Đặt tên

- Thư mục module: kebab-case; component React: PascalCase.jsx; hook: useSomething.js.
- Backend: movie.controller.js, movie.service.js, movie.repository.js, movie.validator.js.
- CSS theo component: MovieCard.module.css. CSS toàn cục chỉ reset, font, biến màu.
- Biến/hàm JavaScript: camelCase; hằng: UPPER_SNAKE_CASE.
- Bảng/cột database: snake_case. JSON API: camelCase. Chuyển đổi tại repository/service.
- Import đúng chữ hoa/chữ thường để chạy được trên Linux CI.
- Commit: feat(auth): ..., fix(booking): ..., docs(reports): ..., chore(deps): ...

## 9. Hoàn thành một đầu việc

Có giao diện/API tích hợp, xử lý lỗi, kiểm tra quyền phía server, cập nhật hợp đồng nếu cần và ghi cách thử. Không coi màn hình dữ liệu giả là đã hoàn thành nghiệp vụ. Không trả secret/hash/session cho client.
