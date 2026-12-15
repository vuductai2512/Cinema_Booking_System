import { calendarDate, idField, invalid, textField } from '../../../shared/staff-http.js';

export function todayVietnam() {
  return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
}

export function vietnamDayRange(dateStr) {
  const begin = new Date(`${dateStr}T00:00:00+07:00`);
  const end = new Date(+begin + 86400000);
  return { begin, end };
}

export function parsePositiveIntQuery(value, fallback, max, label) {
  if (value === undefined || value === null || value === '') return fallback;
  if (!/^\d+$/.test(String(value))) {
    throw invalid(`${label} phải là số nguyên dương.`);
  }
  const num = Number(value);
  if (!Number.isSafeInteger(num) || num < 1 || num > max) {
    throw invalid(`${label} phải nằm trong khoảng 1 đến ${max}.`);
  }
  return num;
}

export function parseMovieListQuery(query) {
  const search = query.search ? textField(query.search, 'Từ khóa', 200) : null;
  const genreId = query.genreId ? idField(query.genreId, 'Thể loại') : null;
  const cinema = query.cinemaId ? textField(query.cinemaId, 'Cơ sở', 30) : null;
  const date = query.date ? calendarDate(query.date, 'Ngày chiếu') : null;
  const page = parsePositiveIntQuery(query.page, 1, 1000, 'Trang');
  const pageSize = parsePositiveIntQuery(query.pageSize, 20, 100, 'Số mục mỗi trang');
  return { search, genreId, cinema, date, page, pageSize };
}

export function parseShowtimeQuery(params, query) {
  const movie = textField(params.id, 'Phim', 40);
  const date = calendarDate(query.date ?? todayVietnam(), 'Ngày chiếu');
  const cinema = query.cinemaId ? textField(query.cinemaId, 'Cơ sở', 30) : null;
  return { movie, date, cinema };
}
