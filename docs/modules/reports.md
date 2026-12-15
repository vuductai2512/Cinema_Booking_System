# M6 · Thống kê doanh thu và lấp đầy

TV2 đã triển khai [màn thống kê](http://127.0.0.1:5173/staff/reports) cho nhân viên. Xem [thiết lập và API](tv2-cinema-reports.md).

## Chỉ số và bộ lọc

- Lọc theo ngày bắt đầu suất tại Việt Nam, gồm cả hai ngày biên, tối đa 366 ngày. Có thể lọc thêm cơ sở và phim. Bấm **Xem thống kê** sau khi đổi lựa chọn.
- Đếm từng ghế trong `booking_items` thuộc đơn `CONFIRMED`. Cộng giá từng dòng tại thời điểm mua. Bỏ qua đơn đang giữ, đã hủy và hết hạn. Lần thanh toán thất bại trước khi thanh toán thành công không làm tăng doanh thu.
- Sức chứa lấy từ `showtime_seats`. Tỷ lệ lấp đầy bằng tổng ghế đã bán chia tổng sức chứa, nhân 100 và làm tròn đến hai chữ số thập phân. Khi không có suất, các chỉ số bằng 0.
- Hai biểu đồ nhóm theo ngày chiếu. Bảng chi tiết và CSV dùng cùng danh sách suất. Khi bộ lọc chưa áp dụng, nút CSV tạm khóa.

## Kiểm thử

1. Tạo suất 40 ghế theo [M3](cinema.md). Chọn ngày chiếu của suất, kể cả khi ngày đó là ngày mai. Bộ lọc mặc định kết thúc ở hôm nay.
2. Kiểm tra riêng suất này. Một đơn đã xác nhận gồm ghế 90.000 ₫ và 105.000 ₫ phải cho 2 vé, 195.000 ₫ và 5%. Thêm đơn chờ thanh toán không ảnh hưởng kết quả.
3. Gộp thêm một suất trống 10 ghế. Tổng là 2/50 ghế, tức 4%. Kiểm tra lại từng suất và giá trị trong CSV.
4. Chạy `npm run test:tv2` trong môi trường kiểm thử đã cấu hình. Bộ test ghi đơn mẫu trực tiếp vào MySQL. Chạy lại qua màn thanh toán và soát vé khi TV3 bàn giao M4/M5.
