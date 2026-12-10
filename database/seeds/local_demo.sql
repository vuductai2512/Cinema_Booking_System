USE cinema_local;
SET NAMES utf8mb4;
SET time_zone = '+00:00';
START TRANSACTION;

INSERT INTO genres (name) VALUES ('Hài'), ('Tình cảm'), ('Bí ẩn'), ('Tâm lý'), ('Hoạt hình'), ('Phiêu lưu'), ('Kinh dị'), ('Hành động'), ('Gia đình'), ('Hồi hộp')
ON DUPLICATE KEY UPDATE id = genres.id;

INSERT INTO cinemas (code, name, address) VALUES
  ('TRUNG-TAM', 'CINEMA Trung Tâm', 'Khu vực trung tâm, Hoàn Kiếm, Hà Nội (minh họa)'),
  ('RIVERSIDE', 'CINEMA Riverside', 'Khu vực ven sông, Long Biên, Hà Nội (minh họa)')
ON DUPLICATE KEY UPDATE id = cinemas.id;

INSERT INTO rooms (cinema_id, code, name)
SELECT c.id, p.code, CONCAT('Phòng ', p.code)
FROM cinemas c CROSS JOIN (SELECT 'P1' AS code UNION ALL SELECT 'P2') p
WHERE c.code IN ('TRUNG-TAM', 'RIVERSIDE')
ON DUPLICATE KEY UPDATE id = rooms.id;

INSERT INTO seats (room_id, seat_code, row_label, seat_number, seat_type, position_row, position_column)
WITH seat_rows AS (
  SELECT 'A' AS label, 1 AS pos UNION ALL SELECT 'B', 2 UNION ALL SELECT 'C', 3
  UNION ALL SELECT 'D', 4 UNION ALL SELECT 'E', 5
), seat_columns AS (
  SELECT 1 AS pos UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
  UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8
)
SELECT r.id, CONCAT(sr.label, sc.pos), sr.label, sc.pos,
       IF(sr.pos IN (3, 4) AND sc.pos BETWEEN 3 AND 6, 'VIP', 'STANDARD'), sr.pos, sc.pos
FROM rooms r JOIN cinemas c ON c.id = r.cinema_id
CROSS JOIN seat_rows sr CROSS JOIN seat_columns sc
WHERE c.code IN ('TRUNG-TAM', 'RIVERSIDE') AND r.code IN ('P1', 'P2')
ON DUPLICATE KEY UPDATE id = seats.id;

SET @vietnam_today = DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR);
-- Film details mirror the TaCine catalogue snapshot from 2026-12-10.
-- Metadata and promotional media sources are documented in frontend/public/images/SOURCES.md.
INSERT INTO movies (
  code, title, genre_id, duration_minutes, release_date, description, poster_url,
  age_rating, directors, cast_names, banner_url, trailer_url, source_url
)
SELECT d.code, d.title, g.id, d.duration, CAST(d.release_date AS DATE), d.synopsis, d.poster,
       d.age_rating, d.directors, d.cast_names, d.banner, d.trailer, d.source
FROM (
  SELECT 'bat-ca-ba-tay' AS code, 'Bắt Cá Ba Tay' AS title, 'Hài' AS primary_genre, 119 AS duration, '2026-12-04' AS release_date, 'Khi ba người yêu cũ cùng ngỏ lời quay lại, Yên cho cả ba cơ hội và phải xoay xở để những cuộc hẹn chồng chéo không bị lộ.' AS synopsis, '/images/bat-ca-ba-tay-poster.jpg' AS poster, 'T16' AS age_rating, 'Như Trang' AS directors, 'Thúy Ngân, Steven Nguyễn, Ngô Kiến Huy, Otis' AS cast_names, '/images/bat-ca-ba-tay-banner.jpg' AS banner, 'https://www.youtube.com/watch?v=R5t_0rwVWKs' AS trailer, 'https://touchcinema.com/phim/bat-ca-ba-tay' AS source
  UNION ALL SELECT 'me-min', 'Mẹ Mìn: Giao Kèo Với Quỷ', 'Bí ẩn', 113, '2026-12-02', 'Một nhân vật bí ẩn có thể biến mong ước thành hiện thực. Những người tìm đến bà dần nhận ra cái giá của từng lời giao kèo.', '/images/me-min-poster.jpg', 'T18', 'Jack Carry On', 'Minh Hằng, Nhật Kim Anh, Rima Thanh Vy, Khương Lê', '/images/me-min-banner.jpg', 'https://www.youtube.com/watch?v=XBKp2AWzqNY', 'https://touchcinema.com/phim/me-min'
  UNION ALL SELECT 'wildwood', 'Wildwood: Lời Tiên Tri Của Khu Rừng', 'Hoạt hình', 130, '2026-12-04', 'Prue McKeel và người bạn Curtis bước vào khu rừng kỳ ảo Wildwood để tìm em trai cô sau khi cậu bị một đàn quạ bắt đi.', '/images/wildwood-poster.jpg', 'T13', 'Travis Knight', 'Peyton Elizabeth Lee, Jacob Tremblay, Carey Mulligan, Mahershala Ali', '/images/wildwood-banner.jpg', 'https://www.youtube.com/watch?v=lWmsmtTJdls', 'https://touchcinema.com/phim/wildwood-loi-tien-tri-cua-khu-rung'
  UNION ALL SELECT 'con-mat-thu-ba', 'Con Mắt Thứ Ba', 'Kinh dị', 125, '2026-12-04', 'Một người dẫn podcast tâm linh phát hiện các câu chuyện mình kể có liên hệ với một kẻ sát nhân mang dấu ấn con mắt thứ ba.', '/images/con-mat-thu-ba-poster.jpg', 'T18', 'Hàm Trần', 'Quang Tuấn, Đoàn Minh Anh, Trần Nghĩa, Ngọc Phước', '/images/con-mat-thu-ba-banner.jpg', 'https://www.youtube.com/watch?v=ygQ2JIRJ0EU', 'https://www.bhdstar.vn/phim/soi-chi-do'
  UNION ALL SELECT 'phi-vu-bong-tuyet-vang', 'Phi Vụ Bông Tuyết Vàng', 'Hài', 85, '2026-12-11', 'Một cuộc đấu giá báu vật trên du thuyền đêm Giáng sinh biến thành cuộc giành giật đường thoát khi nhóm cướp chiếm tàu.', '/images/phi-vu-bong-tuyet-vang-poster.jpg', 'T16', 'Dương Khắc Linh, Phạm Hồ Sơn', 'Steven Nguyễn, Vân Trang, Peter Phạm, NSND Kim Xuân', NULL, 'https://www.youtube.com/watch?v=NmTPCfCEOBg', 'https://www.galaxycine.vn/dat-ve/phi-vu-bong-tuyet-vang/'
  UNION ALL SELECT 'don-hang-ma-am', 'Đơn Hàng Ma Ám', 'Kinh dị', 99, '2026-12-11', 'Một nhóm sinh viên mở những kiện hàng bí ẩn và nhận ra mỗi món đồ đều kéo họ đến gần một lời nguyền chết chóc.', '/images/don-hang-ma-am-poster.jpg', 'T18', 'Dinna Jasanti', 'Fatih Unru, Yasamin Jasem, Gabriella Ekaputri', NULL, 'https://www.youtube.com/watch?v=7ewLUjo4ZMk', 'https://touchcinema.com/phim/don-hang-ma-am'
  UNION ALL SELECT 'trai-giam-hanh-phuc', 'Trại Giam Hạnh Phúc', 'Tâm lý', 127, '2026-11-20',
    'Sau khi vào tù vì cứu em gái, thầy giáo Phúc tìm cách thích nghi và dần làm thay đổi mối quan hệ giữa các phạm nhân với người quản giáo.',
    '/images/trai-giam-hanh-phuc-poster.jpg', 'T16', 'Trung Lùn', 'Tuấn Trần, Ma Ran Đô, Lương Thế Thành, Sally Hồng Anh',
    '/images/trai-giam-hanh-phuc-banner.jpg', 'https://www.youtube.com/watch?v=gXfaBKCL9z4', 'https://touchcinema.com/phim/trai-giam-hanh-phuc'
  UNION ALL SELECT 'tuy-dao-doc-hanh', 'Túy Đao Độc Hành', 'Hành động', 92, '2026-12-04',
    'Một đao khách đến thị trấn giữa sa mạc để trả ơn cũ. Khi bọn cướp đe dọa người dân, anh phải quyết định có rút đao một lần nữa hay không.',
    '/images/tuy-dao-doc-hanh-poster.jpg', 'T18', 'Lý Bính Uyên', 'Lý Bính Uyên, Tôn Di Nhiên',
    NULL, 'https://www.youtube.com/watch?v=CLNJ2HRDDi0', 'https://www.cinestar.com.vn/movie/78a2efcd-39e0-47e2-99aa-4c8282054c9c/'
  UNION ALL SELECT 'khoi-nguyen-giang-sinh', 'Khởi Nguyên Giáng Sinh', 'Hồi hộp', 115, '2026-12-11',
    'Khi vua Hê-rô-đê ra lệnh truy sát trẻ sơ sinh tại Bê-lem, Ma-ri-a và Giu-se tìm đường trốn chạy để bảo vệ hài nhi Giê-su.',
    '/images/khoi-nguyen-giang-sinh-poster.jpg', 'T16', 'Alejandro Monteverde', 'Deva Cassel, Sam Worthington, Gael García Bernal, Ben Mendelsohn',
    '/images/khoi-nguyen-giang-sinh-banner.jpg', 'https://www.youtube.com/watch?v=r6T8UmD3Yrs', 'https://touchcinema.com/phim/khoi-nguyen-giang-sinh'
  UNION ALL SELECT 'pororo-giai-cuu-lau-dai-banh-keo', 'Pororo: Giải Cứu Lâu Đài Bánh Kẹo', 'Hoạt hình', 67, '2026-12-11',
    'Pororo và nhóm bạn lên đường giải lời nguyền cho Ông già Noel sau khi phù thủy Bunny biến ông thành búp bê.',
    '/images/pororo-giai-cuu-lau-dai-banh-keo-poster.jpg', 'P', 'Chun Yoo Rim', 'Sun Lee, So-yeong Hong, Su Jung Ham',
    '/images/pororo-giai-cuu-lau-dai-banh-keo-banner.jpg', 'https://www.youtube.com/watch?v=q_BVzkiv7Wg', 'https://touchcinema.com/phim/pororo-giai-cuu-lau-dai-banh-keo'
) d JOIN genres g ON g.name = d.primary_genre
ON DUPLICATE KEY UPDATE id = movies.id;

INSERT INTO movie_genres (movie_id, genre_id)
SELECT m.id, g.id
FROM (
  SELECT 'bat-ca-ba-tay' AS movie_code, 'Hài' AS genre
  UNION ALL SELECT 'bat-ca-ba-tay', 'Tình cảm'
  UNION ALL SELECT 'me-min', 'Bí ẩn'
  UNION ALL SELECT 'me-min', 'Tâm lý'
  UNION ALL SELECT 'wildwood', 'Hoạt hình'
  UNION ALL SELECT 'wildwood', 'Phiêu lưu'
  UNION ALL SELECT 'con-mat-thu-ba', 'Kinh dị'
  UNION ALL SELECT 'phi-vu-bong-tuyet-vang', 'Hài'
  UNION ALL SELECT 'phi-vu-bong-tuyet-vang', 'Hành động'
  UNION ALL SELECT 'don-hang-ma-am', 'Kinh dị'
  UNION ALL SELECT 'trai-giam-hanh-phuc', 'Tâm lý'
  UNION ALL SELECT 'trai-giam-hanh-phuc', 'Gia đình'
  UNION ALL SELECT 'trai-giam-hanh-phuc', 'Hài'
  UNION ALL SELECT 'tuy-dao-doc-hanh', 'Hành động'
  UNION ALL SELECT 'khoi-nguyen-giang-sinh', 'Hồi hộp'
  UNION ALL SELECT 'pororo-giai-cuu-lau-dai-banh-keo', 'Hoạt hình'
) d
JOIN movies m ON m.code = d.movie_code
JOIN genres g ON g.name = d.genre
ON DUPLICATE KEY UPDATE movie_id = movie_genres.movie_id;

INSERT INTO showtimes (movie_id, room_id, start_time, end_time, standard_price, vip_price)
WITH days AS (SELECT 0 AS n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4),
slots AS (
  SELECT 'P1' AS room, 'bat-ca-ba-tay' AS movie, '10:00:00' AS local_time
  UNION ALL SELECT 'P1', 'me-min', '14:00:00'
  UNION ALL SELECT 'P1', 'wildwood', '17:00:00'
  UNION ALL SELECT 'P1', 'con-mat-thu-ba', '20:00:00'
  UNION ALL SELECT 'P2', 'con-mat-thu-ba', '11:00:00'
  UNION ALL SELECT 'P2', 'wildwood', '15:00:00'
  UNION ALL SELECT 'P2', 'bat-ca-ba-tay', '18:00:00'
  UNION ALL SELECT 'P2', 'me-min', '21:00:00'
  UNION ALL SELECT 'P1', 'trai-giam-hanh-phuc', '22:30:00'
  UNION ALL SELECT 'P2', 'tuy-dao-doc-hanh', '13:20:00'
), demo_schedule AS (
  SELECT m.id AS movie_id, r.id AS room_id, m.duration_minutes,
         TIMESTAMP(DATE_ADD(@vietnam_today, INTERVAL d.n DAY), sl.local_time)
           - INTERVAL 7 HOUR + INTERVAL IF(c.code = 'RIVERSIDE', 30, 0) MINUTE AS starts_at,
         IF(c.code = 'RIVERSIDE', 85000, 95000) AS price
  FROM slots sl JOIN rooms r ON r.code = sl.room
  JOIN cinemas c ON c.id = r.cinema_id JOIN movies m ON m.code = sl.movie
  CROSS JOIN days d
  WHERE c.code IN ('TRUNG-TAM', 'RIVERSIDE')
    AND DATE_ADD(@vietnam_today, INTERVAL d.n DAY) >= m.release_date
)
SELECT ds.movie_id, ds.room_id, ds.starts_at, ds.starts_at + INTERVAL ds.duration_minutes MINUTE,
       ds.price, ds.price + 20000
FROM demo_schedule ds
WHERE NOT EXISTS (
  SELECT 1 FROM showtimes existing
  WHERE existing.room_id = ds.room_id AND existing.start_time < ds.starts_at + INTERVAL ds.duration_minutes MINUTE
    AND existing.end_time > ds.starts_at
);

INSERT INTO showtime_seats (showtime_id, room_id, seat_id, seat_code_snapshot, seat_type_snapshot, unit_price)
SELECT sh.id, sh.room_id, s.id, s.seat_code, s.seat_type,
       IF(s.seat_type = 'VIP', sh.vip_price, sh.standard_price)
FROM showtimes sh JOIN seats s ON s.room_id = sh.room_id
JOIN rooms r ON r.id = sh.room_id JOIN cinemas c ON c.id = r.cinema_id JOIN movies m ON m.id = sh.movie_id
WHERE c.code IN ('TRUNG-TAM', 'RIVERSIDE') AND r.code IN ('P1', 'P2')
  AND m.code IN ('bat-ca-ba-tay', 'me-min', 'wildwood', 'con-mat-thu-ba', 'trai-giam-hanh-phuc', 'tuy-dao-doc-hanh')
  AND sh.start_time >= TIMESTAMP(@vietnam_today) - INTERVAL 7 HOUR
  AND sh.start_time < TIMESTAMP(@vietnam_today) + INTERVAL 5 DAY - INTERVAL 7 HOUR
ON DUPLICATE KEY UPDATE id = showtime_seats.id;

COMMIT;
