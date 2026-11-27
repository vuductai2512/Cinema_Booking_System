# Trạng thái và quy tắc dùng chung

## Giá trị thống nhất

- Role: CUSTOMER, STAFF.
- Seat type: STANDARD, VIP.
- Booking: PENDING_PAYMENT → CONFIRMED | EXPIRED | CANCELLED. Ba trạng thái sau là kết thúc trong phạm vi hiện tại.
- Showtime seat: AVAILABLE → HELD → BOOKED; HELD → AVAILABLE nếu hủy/hết hạn. Ghế BOOKED không tự giải phóng.
- Payment attempt: SUCCESS hoặc FAILED; chỉ ghi SUCCESS khi giao dịch xác nhận đơn thực sự thành công. Yêu cầu hết hạn bị từ chối và không sinh vé.

## Thời gian và hiển thị

- Giữ ghế tối đa 5 phút; expiresAt = min(serverNow + 5 phút, showtime.startTime).
- now >= expiresAt là hết hạn. now >= startTime thì không giữ/mua được nữa.
- Client chỉ hiển thị đếm ngược từ serverNow/expiresAt; refresh không gia hạn.
- API công khai ẩn suất đã bắt đầu; API giữ/thanh toán kiểm tra lại tại server.
- Trạng thái ghế frontend có thể polling 5 giây; chỉ giao dịch giữ ghế mới xác nhận quyền giữ.

## Tính nhất quán M4/M5

- Một đơn thuộc một user, một suất; nhiều ghế. Giá từng ghế được chốt từ server.
- Có tối đa một đơn chờ còn hạn cho mỗi user/suất; kiểm tra có khóa phù hợp, không chỉ query rồi insert rời rạc.
- Toàn bộ ghế phải được giữ hoặc bán cùng nhau trong một transaction; lỗi một ghế thì rollback.
- UNIQUE(showtime_id, seat_id) trên showtime_seats.
- booking_items giữ snapshot ghế/giá của đơn, kể cả đơn hết hạn; không dùng booking_items đơn hết hạn để suy ra ghế đang bán.
- Giữ ghế, giải phóng và thanh toán dùng một chính sách khóa thống nhất. Khóa các booking liên quan theo ID tăng dần, rồi các showtime_seats theo ID tăng dần; phát hiện quan hệ mới thì rollback và thử lại theo thứ tự. Xử lý deadlock bằng retry hữu hạn.
- Giải phóng chỉ các ghế status HELD và booking_id đúng đơn; không xóa ghế của lượt giữ mới.
- Worker quét hết hạn chỉ hỗ trợ dọn dẹp; API cũng phải kiểm tra và thu hồi hạn trong transaction khi cần.
- Mỗi đơn tối đa một thành công, một vé. Request thanh toán lặp phải trả kết quả cũ, không tạo doanh thu hai lần. Có unique/ràng buộc và kiểm tra trạng thái dưới khóa.
- Lần thanh toán FAILED không gia hạn; có thể thử lại khi còn hạn.
- Không hủy/hoàn tiền đơn đã CONFIRMED trong phiên bản đầu.
- Một mã vé dùng cho toàn bộ ghế của đơn, soát một lần; không sửa checked_in_at khi soát lại.

## Lịch chiếu và chỉnh dữ liệu

- endTime = startTime + thời lượng phim. Hai suất cùng phòng trùng nếu newStart < oldEnd AND newEnd > oldStart. Khóa phòng khi kiểm tra/tạo để tránh tạo trùng đồng thời.
- Phòng có suất thì không sửa cấu trúc ghế; phim có suất thì không sửa thời lượng trong phiên bản đầu.
- Suất đã có giữ ghế/vé thì không sửa phim/phòng/thời gian/giá.

## Báo cáo

- Lọc theo ngày chiếu. Nhãn biểu đồ: Doanh thu vé theo ngày chiếu.
- Chỉ đơn CONFIRMED mới tính doanh thu và vé bán; một đơn ba ghế = ba vé.
- Tổng doanh thu từ giá snapshot booking_items, không cộng mọi payment attempt hoặc nhân đôi do JOIN.
- Ghế HELD không phải ghế bán. Vé chưa soát vẫn tính doanh thu.
- Lấp đầy suất = ghế bán / ghế của suất × 100%; tổng hợp = tổng ghế bán / tổng sức chứa suất × 100%, không trung bình đơn giản các %.
