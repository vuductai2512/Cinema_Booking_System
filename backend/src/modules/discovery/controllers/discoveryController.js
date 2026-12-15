import { idField, missing, textField } from '../../../shared/staff-http.js';
import {
  findCinemaDetail,
  findMovieByIdentifier,
  findShowtimeAvailability,
  listCinemas,
  listGenres,
  listMovieShowtimes,
  listMovies,
} from '../repositories/discoveryRepository.js';
import { parseMovieListQuery, parseShowtimeQuery } from '../validators/discoveryValidator.js';

export async function handleListGenres(_req, res) {
  res.json({ data: await listGenres() });
}

export async function handleListCinemas(_req, res) {
  res.json({ data: await listCinemas() });
}

export async function handleGetCinema(req, res) {
  const identifier = textField(req.params.id, 'Cơ sở', 30);
  const cinema = await findCinemaDetail(identifier);
  if (!cinema) throw missing('Cơ sở không tồn tại.');
  res.json({ data: cinema });
}

export async function handleListMovies(req, res) {
  const filters = parseMovieListQuery(req.query);
  const { items, meta } = await listMovies(filters);
  res.json({ data: items, meta });
}

export async function handleGetMovie(req, res) {
  const identifier = textField(req.params.id, 'Phim', 40);
  const film = await findMovieByIdentifier(identifier);
  if (!film) throw missing('Phim không tồn tại.');
  res.json({ data: film });
}

export async function handleListMovieShowtimes(req, res) {
  const query = parseShowtimeQuery(req.params, req.query);
  const showtimes = await listMovieShowtimes(query);
  res.json({ data: showtimes });
}

export async function handleGetShowtimeAvailability(req, res) {
  const showtimeId = idField(req.params.id, 'Suất chiếu');
  const showtime = await findShowtimeAvailability(showtimeId);
  if (!showtime) throw missing('Suất chiếu không tồn tại.');
  res.json({ data: showtime });
}
