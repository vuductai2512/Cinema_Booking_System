import { db, transaction } from '../../shared/mysql.js';
import { calendarDate, conflict, idField, integerField, invalid, list, missing, one, textField } from '../../shared/staff-http.js';

export async function cinemaOptions() {
  const [cinemas, genres] = await Promise.all([
    list(db(), 'SELECT id, code, name FROM cinemas ORDER BY name'),
    list(db(), 'SELECT id, name FROM genres ORDER BY name'),
  ]);
  return { cinemas, genres };
}

const movieFields = `m.id, m.code, m.title, m.genre_id AS genreId, g.name AS genreName,
  m.duration_minutes AS durationMinutes, m.release_date AS releaseDate,
  m.description, m.poster_url AS posterUrl, m.trailer_url AS trailerUrl`;
const movieSource = 'FROM movies m JOIN genres g ON g.id = m.genre_id';

export function getMovies() {
  return list(db(), 'SELECT ' + movieFields + ' ' + movieSource + ' ORDER BY m.title, m.id');
}

function posterUrl(value) {
  const url = textField(value, 'Ảnh poster', 500, true);
  if (url && !/^\/images\/[\w./-]+$/i.test(url) && !/^https?:\/\/[^\s]+$/i.test(url)) {
    throw invalid('Poster cần là link HTTP(S) hoặc đường dẫn /images/...');
  }
  return url;
}

function trailerUrl(value) {
  const url = textField(value, 'Link trailer', 500, true);
  if (url && !/^https?:\/\/[^\s]+$/i.test(url)) {
    throw invalid('Link trailer cần là đường dẫn HTTP(S) hợp lệ.');
  }
  return url;
}

export function saveMovie(body = {}, movieId) {
  const code = textField(body.code, 'Mã phim', 40);
  const title = textField(body.title, 'Tên phim', 200);
  const genreId = idField(body.genreId, 'Thể loại');
  const duration = integerField(body.durationMinutes, 'Thời lượng', 1440);
  const releaseDate = calendarDate(body.releaseDate, 'Ngày khởi chiếu');
  const description = textField(body.description, 'Mô tả', 10000);
  const poster = posterUrl(body.posterUrl);
  const trailer = trailerUrl(body.trailerUrl);
  return transaction(async connection => {
    if (!await one(connection, 'SELECT id FROM genres WHERE id = ?', [genreId])) {
      throw missing('Thể loại không tồn tại.');
    }
    if (movieId) {
      const current = await one(connection, 'SELECT genre_id, duration_minutes, release_date FROM movies WHERE id = ? FOR UPDATE', [movieId]);
      if (!current) throw missing('Phim không tồn tại.');
      if (duration !== current.duration_minutes &&
          await one(connection, 'SELECT id FROM showtimes WHERE movie_id = ? LIMIT 1', [movieId])) {
        throw conflict('MOVIE_HAS_SHOWTIMES', 'Phim đã có suất chiếu. Hãy giữ nguyên thời lượng.');
      }
      if (releaseDate > current.release_date && await one(connection,
        'SELECT id FROM showtimes WHERE movie_id = ? AND start_time < ? LIMIT 1',
        [movieId, new Date(releaseDate + 'T00:00:00+07:00')])) {
        throw conflict('MOVIE_RELEASE_TOO_LATE', 'Ngày khởi chiếu không được sau ngày đã xếp suất cho phim.');
      }
      await connection.execute(
        'UPDATE movies SET code=?, title=?, genre_id=?, duration_minutes=?, release_date=?, description=?, poster_url=?, trailer_url=? WHERE id=?',
        [code, title, genreId, duration, releaseDate, description, poster, trailer, movieId],
      );
      if (String(current.genre_id) !== genreId) {
        await connection.execute('DELETE FROM movie_genres WHERE movie_id = ? AND genre_id = ?', [movieId, current.genre_id]);
      }
    } else {
      const [result] = await connection.execute(
        'INSERT INTO movies (code,title,genre_id,duration_minutes,release_date,description,poster_url,trailer_url) VALUES (?,?,?,?,?,?,?,?)',
        [code, title, genreId, duration, releaseDate, description, poster, trailer],
      );
      movieId = String(result.insertId);
    }
    await connection.execute('INSERT IGNORE INTO movie_genres (movie_id,genre_id) VALUES (?,?)', [movieId, genreId]);
    return one(connection, 'SELECT ' + movieFields + ' ' + movieSource + ' WHERE m.id = ?', [movieId]);
  });
}

const roomFields = 'r.id, r.cinema_id AS cinemaId, c.name AS cinemaName, r.code, r.name';
const roomSource = 'FROM rooms r JOIN cinemas c ON c.id = r.cinema_id';

export function getRooms() {
  return list(db(), `SELECT ${roomFields},
    (SELECT COUNT(*) FROM seats WHERE room_id = r.id) AS capacity,
    EXISTS(SELECT 1 FROM showtimes WHERE room_id = r.id) AS hasShowtimes
    ${roomSource} ORDER BY c.name, r.code`);
}

export function saveRoom(body = {}, roomId) {
  const cinemaId = idField(body.cinemaId, 'Cơ sở');
  const code = textField(body.code, 'Mã phòng', 30);
  const name = textField(body.name, 'Tên phòng', 120);
  return transaction(async connection => {
    if (!await one(connection, 'SELECT id FROM cinemas WHERE id = ?', [cinemaId])) {
      throw missing('Cơ sở không tồn tại.');
    }
    if (roomId) {
      const room = await one(connection, 'SELECT cinema_id FROM rooms WHERE id = ? FOR UPDATE', [roomId]);
      if (!room) throw missing('Phòng không tồn tại.');
      if (String(room.cinema_id) !== cinemaId &&
          await one(connection, 'SELECT id FROM showtimes WHERE room_id = ? LIMIT 1', [roomId])) {
        throw conflict('ROOM_HAS_SHOWTIMES', 'Phòng đã có suất chiếu và không thể chuyển cơ sở.');
      }
      await connection.execute('UPDATE rooms SET cinema_id=?, code=?, name=? WHERE id=?', [cinemaId, code, name, roomId]);
    } else {
      const [result] = await connection.execute(
        'INSERT INTO rooms (cinema_id,code,name) VALUES (?,?,?)', [cinemaId, code, name],
      );
      roomId = String(result.insertId);
    }
    return one(connection, 'SELECT ' + roomFields + ' ' + roomSource + ' WHERE r.id = ?', [roomId]);
  });
}

const selectSeats = `SELECT id, seat_code AS seatCode, row_label AS rowLabel, seat_number AS seatNumber,
  seat_type AS seatType, position_row AS positionRow, position_column AS positionColumn
  FROM seats WHERE room_id = ? ORDER BY position_row, position_column`;

export async function getRoomSeats(roomId) {
  const room = await one(db(), 'SELECT ' + roomFields + ' ' + roomSource + ' WHERE r.id = ?', [roomId]);
  if (!room) throw missing('Phòng không tồn tại.');
  const [seats, showtime] = await Promise.all([
    list(db(), selectSeats, [roomId]),
    one(db(), 'SELECT id FROM showtimes WHERE room_id = ? LIMIT 1', [roomId]),
  ]);
  return { room, seats, editable: !showtime };
}

function validateSeats(seats) {
  if (!Array.isArray(seats) || !seats.length || seats.length > 900) {
    throw invalid('Sơ đồ phải có từ 1 đến 900 ghế.');
  }
  const codes = new Set();
  const positions = new Set();
  const labels = new Set();
  return seats.map(seat => {
    const code = textField(seat?.seatCode, 'Mã ghế', 12).toUpperCase();
    const row = textField(seat?.rowLabel, 'Hàng ghế', 6).toUpperCase();
    const number = integerField(seat?.seatNumber, 'Số ghế', 9999);
    const positionRow = integerField(seat?.positionRow, 'Vị trí hàng', 100);
    const positionColumn = integerField(seat?.positionColumn, 'Vị trí cột', 100);
    const type = seat?.seatType;
    if (!/^[A-Z0-9-]+$/.test(code) || !/^[A-Z0-9]+$/.test(row) || !['STANDARD','VIP'].includes(type)) {
      throw invalid('Kiểm tra lại mã, hàng và loại ghế.');
    }
    const position = positionRow + ':' + positionColumn;
    if (codes.has(code) || positions.has(position)) throw invalid('Mã hoặc vị trí ghế bị trùng.');
    const label = row + ':' + number;
    if (labels.has(label)) throw invalid('Số ghế bị trùng trong cùng một hàng.');
    labels.add(label);
    codes.add(code);
    positions.add(position);
    return [code, row, number, type, positionRow, positionColumn];
  });
}

export function replaceRoomSeats(roomId, seats) {
  const values = validateSeats(seats);
  return transaction(async connection => {
    if (!await one(connection, 'SELECT id FROM rooms WHERE id = ? FOR UPDATE', [roomId])) {
      throw missing('Phòng không tồn tại.');
    }
    if (await one(connection, 'SELECT id FROM showtimes WHERE room_id = ? LIMIT 1', [roomId])) {
      throw conflict('ROOM_HAS_SHOWTIMES', 'Phòng đã có suất chiếu. Sơ đồ ghế được khóa.');
    }
    await connection.execute('DELETE FROM seats WHERE room_id = ?', [roomId]);
    await connection.query(
      'INSERT INTO seats (room_id,seat_code,row_label,seat_number,seat_type,position_row,position_column) VALUES ?',
      [values.map(seat => [roomId, ...seat])],
    );
    return list(connection, selectSeats, [roomId]);
  });
}
