# M3 · Quản lý phim, phòng, ghế và suất chiếu

TV2 đã triển khai giao diện tại [/staff/cinema](http://127.0.0.1:5173/staff/cinema). Xem [cách chạy, sơ đồ dữ liệu và API](tv2-cinema-reports.md).

## Kiểm tra trước buổi demo

1. Đăng nhập nhân viên. Thêm phim có mã chưa sử dụng, thể loại, thời lượng 110 phút, ngày khởi chiếu, mô tả và đường dẫn poster. Sửa tên rồi kiểm tra lại trong danh sách. Mã phim trùng trả 409.
2. Tạo phòng mới ở Riverside. Tạo sơ đồ 5 hàng × 8 ghế, hàng cuối VIP. Bấm một ghế để đổi loại rồi lưu. Phòng chưa lưu ghế chưa thể tạo suất.
3. Chọn phim và phòng trên, đặt suất 18:00 ngày mai theo giờ Việt Nam, giá thường 90.000 ₫ và VIP 105.000 ₫. Ngày này phải từ ngày khởi chiếu trở đi. Kiểm tra giờ kết thúc 19:50 và 40 ghế.
4. Thêm suất thứ hai cùng phòng lúc 19:49 phải bị chặn. Lúc 19:50 được phép. Không thay đổi sơ đồ sau khi có suất, thời lượng phim đã xếp lịch hoặc dời ngày khởi chiếu sau suất đầu tiên.
5. Tải lại trang khách, chọn đúng rạp, phim và ngày. Dùng **Chọn ngày khác** cho ngày xa hơn năm ngày hiển thị. Chọn suất rồi kiểm tra giá và mã trong `/booking?showtimeId=...` khớp với màn nhân viên.

## Bàn giao TV3

ID của suất phụ thuộc từng database. Lấy ID hiện trên thông báo lưu hoặc danh sách **Suất chiếu**. Có thể tìm một suất còn ghế thường và VIP bằng truy vấn sau.

```sql
SELECT s.id AS showtimeId, m.title, c.name, r.code,
       DATE_ADD(s.start_time, INTERVAL 7 HOUR) AS startVN,
       s.standard_price, s.vip_price
FROM showtimes s JOIN rooms r ON r.id = s.room_id
JOIN cinemas c ON c.id = r.cinema_id JOIN movies m ON m.id = s.movie_id
WHERE s.start_time > UTC_TIMESTAMP()
  AND EXISTS (SELECT 1 FROM showtime_seats x WHERE x.showtime_id = s.id
              AND x.status = 'AVAILABLE' AND x.seat_type_snapshot = 'STANDARD')
  AND EXISTS (SELECT 1 FROM showtime_seats x WHERE x.showtime_id = s.id
              AND x.status = 'AVAILABLE' AND x.seat_type_snapshot = 'VIP')
ORDER BY s.start_time, s.id LIMIT 1;
```

M3 sinh dữ liệu `showtime_seats`. TV3 đọc dữ liệu này để triển khai `GET /api/showtimes/:id/seats`, trang chọn ghế, giữ và thanh toán. M1 cần cung cấp phiên đăng nhập chung theo [hợp đồng](../contracts/api-contracts.md).
