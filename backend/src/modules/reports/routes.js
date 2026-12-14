import { Router } from 'express';
import { db } from '../../shared/mysql.js';
import { calendarDate, idField, invalid, list, respond } from '../../shared/staff-http.js';
import { requireStaff } from '../../shared/staff-session.js';

const router = Router();
const dayMs = 86400000;
const utcMidnight = day => new Date(day + 'T00:00:00+07:00');
const vnToday = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0,10);

function filters(query) {
  const to = calendarDate(query.to ?? vnToday(), 'Đến ngày');
  const from = calendarDate(query.from ?? to.slice(0,8) + '01', 'Từ ngày');
  const begin = utcMidnight(from);
  const end = new Date(+utcMidnight(to) + dayMs);
  if (+end <= +begin || +end - +begin > 366 * dayMs) {
    throw invalid('Chọn khoảng ngày hợp lệ, tối đa 366 ngày.');
  }
  const where = ['s.start_time >= ?', 's.start_time < ?'];
  const args = [begin, end];
  if (query.movieId) {
    where.push('s.movie_id = ?');
    args.push(idField(query.movieId, 'Phim'));
  }
  if (query.cinemaId) {
    where.push('r.cinema_id = ?');
    args.push(idField(query.cinemaId, 'Cơ sở'));
  }
  return { from, to, where, args };
}

const occupancy = (sold, capacity) => capacity ? Math.round(sold * 10000 / capacity) / 100 : 0;
const totals = () => ({ showtimeCount: 0, capacity: 0, ticketsSold: 0, revenue: 0 });

function accumulate(target, row) {
  target.showtimeCount += 1;
  target.capacity += row.capacity;
  target.ticketsSold += row.ticketsSold;
  target.revenue += row.revenue;
}

function withRate(row) {
  return { ...row, occupancyRate: occupancy(row.ticketsSold, row.capacity) };
}

async function buildReport(query) {
  const {from, to, where, args} = filters(query);
  const data = await list(db(), `WITH scoped AS (
    SELECT s.id, s.start_time, s.movie_id, s.room_id, r.cinema_id
    FROM showtimes s JOIN rooms r ON r.id=s.room_id
    WHERE ${where.join(' AND ')}
  ), seats_by_showtime AS (
    SELECT i.showtime_id, COUNT(*) AS capacity
    FROM showtime_seats i JOIN scoped s ON s.id=i.showtime_id GROUP BY i.showtime_id
  ), sales_by_showtime AS (
    SELECT b.showtime_id, COUNT(*) AS ticketsSold, SUM(bi.unit_price) AS revenue
    FROM bookings b JOIN scoped s ON s.id=b.showtime_id
    JOIN booking_items bi ON bi.booking_id=b.id AND bi.showtime_id=b.showtime_id
    WHERE b.status='CONFIRMED' GROUP BY b.showtime_id
  )
  SELECT s.id, s.start_time AS startTime, DATE(DATE_ADD(s.start_time, INTERVAL 7 HOUR)) AS showDate,
    m.title AS movieTitle, r.code AS roomCode, c.name AS cinemaName,
    COALESCE(i.capacity,0) AS capacity, COALESCE(b.ticketsSold,0) AS ticketsSold, COALESCE(b.revenue,0) AS revenue
  FROM scoped s JOIN movies m ON m.id=s.movie_id JOIN rooms r ON r.id=s.room_id
  JOIN cinemas c ON c.id=s.cinema_id LEFT JOIN seats_by_showtime i ON i.showtime_id=s.id
  LEFT JOIN sales_by_showtime b ON b.showtime_id=s.id ORDER BY s.start_time,s.id`, args);
  const summary = totals();
  const byDay = new Map();
  const showtimes = data.map(row => {
    const counts = { capacity: Number(row.capacity), ticketsSold: Number(row.ticketsSold), revenue: Number(row.revenue) };
    const day = byDay.get(row.showDate) ?? totals();
    accumulate(day, counts);
    byDay.set(row.showDate, day);
    accumulate(summary, counts);
    return withRate({ ...row, ...counts });
  });
  const days = [...byDay].map(([date, day]) => withRate({ date, ...day }));
  return { from, to, summary: withRate(summary), days, showtimes };
}

router.use('/staff/reports', requireStaff);
router.get('/staff/reports/summary', respond(req => buildReport(req.query)));
router.get('/staff/reports/revenue', respond(async req => (await buildReport(req.query)).days.map(
  ({ date, ticketsSold, revenue }) => ({ date, ticketsSold, revenue }),
)));
router.get('/staff/reports/occupancy', respond(async req => (await buildReport(req.query)).days.map(
  ({ date, capacity, ticketsSold, occupancyRate }) => ({ date, capacity, ticketsSold, occupancyRate }),
)));
router.get('/staff/reports/showtimes', respond(async req => (await buildReport(req.query)).showtimes));

export default router;
