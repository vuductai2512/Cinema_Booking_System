import { db, transaction } from '../../shared/mysql.js';
import { conflict, idField, integerField, invalid, list, missing, one } from '../../shared/staff-http.js';

const selectShowtimes = `SELECT s.id, s.movie_id AS movieId, s.room_id AS roomId, r.cinema_id AS cinemaId,
  m.title AS movieTitle, r.name AS roomName, r.code AS roomCode, c.name AS cinemaName,
  s.start_time AS startTime, s.end_time AS endTime, s.standard_price AS standardPrice,
  s.vip_price AS vipPrice, (SELECT COUNT(*) FROM showtime_seats WHERE showtime_id = s.id) AS capacity
  FROM showtimes s JOIN movies m ON m.id = s.movie_id JOIN rooms r ON r.id = s.room_id
  JOIN cinemas c ON c.id = r.cinema_id`;

export function getShowtimes(query) {
  const conditions = [];
  const args = [];
  if (query.movieId) {
    conditions.push('s.movie_id = ?');
    args.push(idField(query.movieId, 'Phim'));
  }
  if (query.roomId) {
    conditions.push('s.room_id = ?');
    args.push(idField(query.roomId, 'Phòng'));
  }
  if (query.scope === 'past') conditions.push('s.start_time <= UTC_TIMESTAMP()');
  else conditions.push('s.start_time > UTC_TIMESTAMP()');
  return list(db(), selectShowtimes + ' WHERE ' + conditions.join(' AND ') +
    (query.scope === 'past' ? ' ORDER BY s.start_time DESC, s.id DESC LIMIT 300'
      : ' ORDER BY s.start_time, s.id LIMIT 300'), args);
}

export function saveShowtime(body = {}, staffId, showtimeId) {
  const movieId = idField(body.movieId, 'Phim');
  const roomId = idField(body.roomId, 'Phòng');
  const standardPrice = integerField(body.standardPrice, 'Giá ghế thường', 10000000);
  const vipPrice = integerField(body.vipPrice, 'Giá ghế VIP', 10000000);
  if (typeof body.startTime !== 'string' || !/^20\d\d-\d\d-\d\dT\d\d:\d\d(?::00(?:\.000)?)?Z$/.test(body.startTime)) {
    throw invalid('Giờ bắt đầu phải là thời gian UTC theo ISO 8601, chính xác tới phút.');
  }
  const start = new Date(body.startTime);
  if (!Number.isFinite(+start) || start.toISOString().slice(0,16) !== body.startTime.slice(0,16)) {
    throw invalid('Giờ bắt đầu không hợp lệ.');
  }
  return transaction(async connection => {
    const original = showtimeId
      ? await one(connection, 'SELECT room_id FROM showtimes WHERE id = ?', [showtimeId])
      : null;
    if (showtimeId && !original) throw missing('Suất chiếu không tồn tại.');
    const film = await one(connection, 'SELECT duration_minutes, release_date FROM movies WHERE id = ? FOR UPDATE', [movieId]);
    if (!film) throw missing('Phim không tồn tại.');
    const rooms = [...new Set([String(original?.room_id ?? roomId), roomId])];
    const locked = await list(connection, 'SELECT id FROM rooms WHERE id IN (' + rooms.map(() => '?').join(',') + ') ORDER BY id FOR UPDATE', rooms);
    if (locked.length !== rooms.length) throw missing('Phòng chiếu không tồn tại.');
    if (+start <= Date.now()) throw invalid('Giờ chiếu phải ở trong tương lai.');
    if (new Date(+start + 7 * 3600000).toISOString().slice(0,10) < film.release_date) {
      throw invalid('Suất chiếu phải từ ngày khởi chiếu của phim.');
    }
    if (showtimeId) {
      const current = await one(connection, 'SELECT room_id, start_time FROM showtimes WHERE id = ? FOR UPDATE', [showtimeId]);
      if (!current || String(current.room_id) !== String(original.room_id)) {
        throw conflict('SHOWTIME_CHANGED', 'Suất vừa được cập nhật. Tải lại danh sách rồi thử lại.');
      }
      if (+current.start_time <= Date.now()) throw conflict('SHOWTIME_STARTED', 'Suất đã bắt đầu và không thể sửa.');
      const inventory = await list(connection, 'SELECT status FROM showtime_seats WHERE showtime_id = ? ORDER BY id FOR UPDATE', [showtimeId]);
      if (inventory.some(seat => seat.status !== 'AVAILABLE') ||
          await one(connection, 'SELECT id FROM bookings WHERE showtime_id = ? LIMIT 1', [showtimeId])) {
        throw conflict('SHOWTIME_HAS_BOOKINGS', 'Suất đã có giao dịch đặt ghế và không thể sửa.');
      }
    }
    if (!await one(connection, 'SELECT id FROM seats WHERE room_id = ? LIMIT 1', [roomId])) {
      throw conflict('ROOM_WITHOUT_SEATS', 'Hãy lưu sơ đồ ghế của phòng trước khi tạo suất.');
    }
    const end = new Date(+start + film.duration_minutes * 60000);
    const collision = await one(connection, `SELECT id FROM showtimes
      WHERE room_id = ? AND start_time < ? AND end_time > ? AND (? IS NULL OR id <> ?) LIMIT 1`,
      [roomId, end, start, showtimeId ?? null, showtimeId ?? null]);
    if (collision) throw conflict('SHOWTIME_OVERLAP', 'Suất bị trùng thời gian với một suất khác trong cùng phòng.');
    if (showtimeId) {
      await connection.execute('DELETE FROM showtime_seats WHERE showtime_id = ?', [showtimeId]);
      await connection.execute('UPDATE showtimes SET movie_id=?,room_id=?,start_time=?,end_time=?,standard_price=?,vip_price=? WHERE id=?',
        [movieId, roomId, start, end, standardPrice, vipPrice, showtimeId]);
    } else {
      const [result] = await connection.execute(
        'INSERT INTO showtimes (movie_id,room_id,start_time,end_time,standard_price,vip_price,created_by) VALUES (?,?,?,?,?,?,?)',
        [movieId, roomId, start, end, standardPrice, vipPrice, staffId],
      );
      showtimeId = String(result.insertId);
    }
    await connection.execute(`INSERT INTO showtime_seats
      (showtime_id,room_id,seat_id,seat_code_snapshot,seat_type_snapshot,unit_price)
      SELECT ?,room_id,id,seat_code,seat_type,IF(seat_type='VIP',?,?)
      FROM seats WHERE room_id = ?`, [showtimeId, vipPrice, standardPrice, roomId]);
    return one(connection, selectShowtimes + ' WHERE s.id = ?', [showtimeId]);
  });
}
