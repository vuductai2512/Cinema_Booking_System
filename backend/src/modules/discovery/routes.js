import { Router } from 'express';
import { db } from '../../shared/mysql.js';
import { calendarDate, idField, list, missing, one, respond, textField } from '../../shared/staff-http.js';

const router = Router();
const dates = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const movieSql = `SELECT m.id, m.code, m.title, m.genre_id AS genreId, g.name AS genreName,
  (SELECT GROUP_CONCAT(genres.name ORDER BY (genres.id=m.genre_id) DESC, genres.name SEPARATOR ' · ')
   FROM movie_genres mg JOIN genres ON genres.id=mg.genre_id WHERE mg.movie_id=m.id) AS genres,
  m.duration_minutes AS durationMinutes, m.release_date AS releaseDate, m.description, m.poster_url AS posterUrl,
  m.age_rating AS ageRating, m.directors, m.cast_names AS castNames, m.banner_url AS bannerUrl,
  m.trailer_url AS trailerUrl, m.source_url AS sourceUrl,
  EXISTS(SELECT 1 FROM showtimes s WHERE s.movie_id=m.id AND s.start_time > UTC_TIMESTAMP()) AS hasFutureShowtimes
  FROM movies m JOIN genres g ON g.id=m.genre_id`;

router.get('/genres', respond(() => list(db(), 'SELECT id,name FROM genres ORDER BY name')));
router.get('/cinemas', respond(() => list(db(), 'SELECT id,code,name,address FROM cinemas ORDER BY id')));
router.get('/movies', respond(req => {
  const where = [];
  const args = [];
  if (req.query.genreId) {
    where.push('EXISTS (SELECT 1 FROM movie_genres mg WHERE mg.movie_id=m.id AND mg.genre_id=?)');
    args.push(idField(req.query.genreId, 'Thể loại'));
  }
  if (req.query.search) {
    where.push('INSTR(m.title, ?) > 0');
    args.push(textField(req.query.search, 'Từ khóa', 200));
  }
  return list(db(), movieSql + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY m.id', args);
}));
router.get('/movies/:id', respond(async req => {
  const value = textField(req.params.id, 'Phim', 40);
  const film = await one(db(), movieSql + (/^\d+$/.test(value) ? ' WHERE m.id=?' : ' WHERE m.code=?'), [value]);
  if (!film) throw missing('Phim không tồn tại.');
  return film;
}));
router.get('/movies/:id/showtimes', respond(req => {
  const movie = textField(req.params.id, 'Phim', 40);
  const day = calendarDate(req.query.date ?? dates(), 'Ngày chiếu');
  const begin = new Date(day + 'T00:00:00+07:00');
  const end = new Date(+begin + 86400000);
  const where = ['s.start_time >= ?', 's.start_time < ?', 's.start_time > UTC_TIMESTAMP()',
    /^\d+$/.test(movie) ? 'm.id = ?' : 'm.code = ?'];
  const params = [begin, end, movie];
  if (req.query.cinemaId) {
    const cinema = textField(req.query.cinemaId, 'Cơ sở', 30);
    where.push(/^\d+$/.test(cinema) ? 'r.cinema_id = ?' : 'c.code = ?');
    params.push(cinema);
  }
  return list(db(), `SELECT s.id, s.start_time AS startTime, s.end_time AS endTime,
    s.standard_price AS standardPrice, s.vip_price AS vipPrice, r.id AS roomId,
    r.code AS roomCode, c.id AS cinemaId FROM showtimes s JOIN movies m ON m.id=s.movie_id
    JOIN rooms r ON r.id=s.room_id JOIN cinemas c ON c.id=r.cinema_id
    WHERE ${where.join(' AND ')} ORDER BY s.start_time,s.id`, params);
}));

export default router;
