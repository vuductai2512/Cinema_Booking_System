import { ticketPrice } from '../../shared/ticket-price.js';
import { Router } from 'express';
import pool from '../../config/database.js';
import {
  sql,
  endpoint,
  detail,
  check,
  showFields,
  joins,
  hold,
  changeSeat,
  key,
  mutate,
  release,
} from './services/store.js';
const router = Router();
router.get(
  '/booking/options',
  endpoint(null, async (req) => {
    const { movie, cinema } = req.query;
    check(
      typeof movie === 'string' && typeof cinema === 'string',
      'Thiếu phim hoặc rạp.',
      400,
      'INVALID_INPUT',
    );
    return sql(
      pool,
      `SELECT ${showFields} FROM showtimes st ${joins} WHERE m.code=? AND c.code=? AND st.start_time>UTC_TIMESTAMP() ORDER BY st.start_time LIMIT 100`,
      [movie, cinema.toUpperCase()],
    );
  }),
);
router.get(
  '/showtimes/:id/seats',
  endpoint(null, async (req, user) => {
    const id = req.params.id;
    check(/^[1-9]\d*$/.test(id), 'Sai mã suất.', 400, 'INVALID_INPUT');
    const [showtime] = await sql(
      pool,
      `SELECT ${showFields} FROM showtimes st ${joins} WHERE st.id=? AND st.start_time>UTC_TIMESTAMP()`,
      [id],
    );
    check(showtime, 'Suất đã bắt đầu hoặc không tồn tại.', 404, 'NOT_FOUND');
    const seats = await sql(
      pool,
      `SELECT s.seat_id seatId,s.seat_code_snapshot seatCode,s.seat_type_snapshot seatType,s.unit_price price,
 p.position_row rowNo,p.position_column colNo,
 CASE WHEN s.status='HELD' AND s.hold_expires_at<=UTC_TIMESTAMP() THEN 'AVAILABLE'
 WHEN s.status='HELD' AND b.user_id=? THEN 'MY_HELD' ELSE s.status END status,
 IF(s.status='HELD' AND s.hold_expires_at>UTC_TIMESTAMP() AND b.user_id=?,b.booking_code,NULL) bookingCode
 FROM showtime_seats s JOIN seats p ON p.id=s.seat_id LEFT JOIN bookings b ON b.id=s.booking_id WHERE s.showtime_id=? ORDER BY rowNo,colNo`,
      [user, user, id],
    );

    for (const seat of seats) {
      seat.price = ticketPrice(showtime.startTime, seat.seatType, seat.price);
    }
    return { showtime, seats };
  }),
);

router.post(
  '/bookings',
  endpoint('CUSTOMER', (req, id) => hold(id, req.body, key(req))),
);
router.get(
  '/me/bookings/:code',
  endpoint('CUSTOMER', (req, id) => detail(req.params.code, id)),
);
router.post(
  '/me/bookings/:code/cancel',
  endpoint('CUSTOMER', async (req, id) => {
    const b = await detail(req.params.code, id);
    return mutate(b.showtimeId, async (db) => {
      const [row] = await sql(
        db,
        "SELECT id FROM bookings WHERE id=? AND status='PENDING_PAYMENT' AND expires_at>UTC_TIMESTAMP() FOR UPDATE",
        [b.id],
      );
      check(row, 'Chỉ hủy được đơn đang chờ còn hạn.');
      await release(db, b.id, 'CANCELLED');
      return { status: 'CANCELLED' };
    });
  }),
);
router.post(
  '/me/bookings/:code/change-seat',
  endpoint('CUSTOMER', (req, user) => changeSeat(user, req.params.code, req.body)),
);
export default router;
