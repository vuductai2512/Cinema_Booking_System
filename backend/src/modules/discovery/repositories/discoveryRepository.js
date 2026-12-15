import { ticketPrice } from '../../../shared/ticket-price.js';
import { db } from '../../../shared/mysql.js';
import { list, one } from '../../../shared/staff-http.js';
import { vietnamDayRange } from '../validators/discoveryValidator.js';

const MOVIE_SELECT = `SELECT m.id, m.code, m.title, m.genre_id AS genreId, g.name AS genreName,
  (SELECT GROUP_CONCAT(genres.name ORDER BY (genres.id = m.genre_id) DESC, genres.name SEPARATOR ' · ')
   FROM movie_genres mg JOIN genres ON genres.id = mg.genre_id WHERE mg.movie_id = m.id) AS genres,
  m.duration_minutes AS durationMinutes, m.release_date AS releaseDate, m.description,
  m.poster_url AS posterUrl, m.age_rating AS ageRating, m.directors, m.cast_names AS castNames,
  m.banner_url AS bannerUrl, m.trailer_url AS trailerUrl, m.source_url AS sourceUrl,
  EXISTS(SELECT 1 FROM showtimes s WHERE s.movie_id = m.id AND s.start_time > UTC_TIMESTAMP()) AS hasFutureShowtimes
  FROM movies m JOIN genres g ON g.id = m.genre_id`;

export async function listGenres() {
  const rows = await list(db(), 'SELECT id, name FROM genres ORDER BY name');
  return rows.map((row) => ({ id: String(row.id), name: row.name }));
}

export async function listCinemas() {
  const rows = await list(db(), 'SELECT id, code, name, address, phone FROM cinemas ORDER BY id');
  return rows.map((row) => ({
    id: String(row.id),
    code: row.code,
    name: row.name,
    address: row.address,
    phone: row.phone ?? '',
  }));
}

export async function findCinemaDetail(identifier) {
  const isNumeric = /^\d+$/.test(identifier);
  const cinema = await one(
    db(),
    `SELECT id, code, name, address, phone FROM cinemas WHERE ${isNumeric ? 'id = ?' : 'code = ?'}`,
    [identifier],
  );
  if (!cinema) return null;
  const rooms = await list(
    db(),
    'SELECT id, code, name FROM rooms WHERE cinema_id = ? ORDER BY code, id',
    [cinema.id],
  );
  return {
    id: String(cinema.id),
    code: cinema.code,
    name: cinema.name,
    address: cinema.address,
    phone: cinema.phone ?? '',
    rooms: rooms.map((r) => ({ id: String(r.id), code: r.code, name: r.name })),
  };
}

export async function listMovies({ search, genreId, cinema, date, page, pageSize }) {
  const where = [];
  const args = [];

  if (genreId) {
    where.push('EXISTS (SELECT 1 FROM movie_genres mg WHERE mg.movie_id = m.id AND mg.genre_id = ?)');
    args.push(genreId);
  }
  if (search) {
    where.push('LOWER(m.title) LIKE LOWER(?)');
    args.push(`%${search}%`);
  }
  if (cinema || date) {
    const showtimeConds = ['s.movie_id = m.id', 's.start_time > UTC_TIMESTAMP()'];
    if (cinema) {
      showtimeConds.push(/^\d+$/.test(cinema) ? 'r.cinema_id = ?' : 'c.code = ?');
      args.push(cinema);
    }
    if (date) {
      const { begin, end } = vietnamDayRange(date);
      showtimeConds.push('s.start_time >= ?', 's.start_time < ?');
      args.push(begin, end);
    }
    where.push(
      `EXISTS (
        SELECT 1 FROM showtimes s
        JOIN rooms r ON r.id = s.room_id
        JOIN cinemas c ON c.id = r.cinema_id
        WHERE ${showtimeConds.join(' AND ')}
      )`,
    );
  }

  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : '';
  const countRow = await one(db(), `SELECT COUNT(*) AS total FROM movies m${whereClause}`, args);
  const total = Number(countRow?.total ?? 0);
  const offset = (page - 1) * pageSize;

  const rows = await list(
    db(),
    `${MOVIE_SELECT}${whereClause} ORDER BY m.id LIMIT ${Number(pageSize)} OFFSET ${Number(offset)}`,
    args,
  );

  return {
    items: rows.map((row) => ({
      ...row,
      id: String(row.id),
      genreId: String(row.genreId),
      hasFutureShowtimes: Boolean(Number(row.hasFutureShowtimes)),
    })),
    meta: { page, pageSize, total },
  };
}

export async function findMovieByIdentifier(identifier) {
  const isNumeric = /^\d+$/.test(identifier);
  const film = await one(
    db(),
    `${MOVIE_SELECT} WHERE ${isNumeric ? 'm.id = ?' : 'm.code = ?'}`,
    [identifier],
  );
  if (!film) return null;
  return {
    ...film,
    id: String(film.id),
    genreId: String(film.genreId),
    hasFutureShowtimes: Boolean(Number(film.hasFutureShowtimes)),
  };
}

function formatShowtimeRow(row) {
  const totalSeats = Number(row.totalSeats ?? 0);
  const availableSeats = Number(row.availableSeats ?? 0);
  const startIso = new Date(row.startTime).toISOString();
  const endIso = new Date(row.endTime).toISOString();
  return {
    id: String(row.id),
    startTime: startIso,
    endTime: endIso,
    standardPrice: ticketPrice(startIso, 'STANDARD', row.standardPrice),
    vipPrice: Number(row.vipPrice),
    roomId: String(row.roomId),
    roomCode: row.roomCode,
    roomName: row.roomName,
    cinemaId: String(row.cinemaId),
    cinemaCode: row.cinemaCode,
    cinemaName: row.cinemaName,
    cinemaAddress: row.cinemaAddress,
    totalSeats,
    availableSeats,
    soldOut: totalSeats > 0 ? availableSeats <= 0 : false,
    cinema: {
      id: String(row.cinemaId),
      code: row.cinemaCode,
      name: row.cinemaName,
      address: row.cinemaAddress,
    },
    room: {
      id: String(row.roomId),
      code: row.roomCode,
      name: row.roomName,
    },
  };
}

export async function listMovieShowtimes({ movie, date, cinema }) {
  const { begin, end } = vietnamDayRange(date);
  const where = [
    's.start_time >= ?',
    's.start_time < ?',
    's.start_time > UTC_TIMESTAMP()',
    /^\d+$/.test(movie) ? 'm.id = ?' : 'm.code = ?',
  ];
  const params = [begin, end, movie];

  if (cinema) {
    where.push(/^\d+$/.test(cinema) ? 'r.cinema_id = ?' : 'c.code = ?');
    params.push(cinema);
  }

  const rows = await list(
    db(),
    `SELECT s.id,
            s.start_time AS startTime,
            s.end_time AS endTime,
            s.standard_price AS standardPrice,
            s.vip_price AS vipPrice,
            r.id AS roomId,
            r.code AS roomCode,
            r.name AS roomName,
            c.id AS cinemaId,
            c.code AS cinemaCode,
            c.name AS cinemaName,
            c.address AS cinemaAddress,
            COUNT(ss.id) AS totalSeats,
            SUM(CASE WHEN ss.status = 'AVAILABLE' OR (ss.status = 'HELD' AND ss.hold_expires_at <= UTC_TIMESTAMP()) THEN 1 ELSE 0 END) AS availableSeats
     FROM showtimes s
     JOIN movies m ON m.id = s.movie_id
     JOIN rooms r ON r.id = s.room_id
     JOIN cinemas c ON c.id = r.cinema_id
     LEFT JOIN showtime_seats ss ON ss.showtime_id = s.id
     WHERE ${where.join(' AND ')}
     GROUP BY s.id, s.start_time, s.end_time, s.standard_price, s.vip_price,
              r.id, r.code, r.name, c.id, c.code, c.name, c.address
     ORDER BY s.start_time, s.id`,
    params,
  );

  return rows.map(formatShowtimeRow);
}

export async function findShowtimeAvailability(showtimeId) {
  const row = await one(
    db(),
    `SELECT s.id,
            s.movie_id AS movieId,
            m.code AS movieCode,
            m.title AS movieTitle,
            s.start_time AS startTime,
            s.end_time AS endTime,
            s.standard_price AS standardPrice,
            s.vip_price AS vipPrice,
            r.id AS roomId,
            r.code AS roomCode,
            r.name AS roomName,
            c.id AS cinemaId,
            c.code AS cinemaCode,
            c.name AS cinemaName,
            c.address AS cinemaAddress,
            UTC_TIMESTAMP() AS serverNow,
            (s.start_time <= UTC_TIMESTAMP()) AS started,
            COUNT(ss.id) AS totalSeats,
            SUM(CASE WHEN ss.status = 'AVAILABLE' OR (ss.status = 'HELD' AND ss.hold_expires_at <= UTC_TIMESTAMP()) THEN 1 ELSE 0 END) AS availableSeats
     FROM showtimes s
     JOIN movies m ON m.id = s.movie_id
     JOIN rooms r ON r.id = s.room_id
     JOIN cinemas c ON c.id = r.cinema_id
     LEFT JOIN showtime_seats ss ON ss.showtime_id = s.id
     WHERE s.id = ?
     GROUP BY s.id, s.movie_id, m.code, m.title, s.start_time, s.end_time, s.standard_price, s.vip_price,
              r.id, r.code, r.name, c.id, c.code, c.name, c.address`,
    [showtimeId],
  );
  if (!row) return null;
  return {
    ...formatShowtimeRow(row),
    movieId: String(row.movieId),
    movieCode: row.movieCode,
    movieTitle: row.movieTitle,
    serverNow: new Date(row.serverNow).toISOString(),
    started: Boolean(Number(row.started)),
  };
}
