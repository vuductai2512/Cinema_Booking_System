import { Router } from 'express';
import { randomInt } from 'node:crypto';
import pool from '../../config/database.js';
import {
  sql,
  endpoint,
  detail,
  check,
  showFields,
  joins,
  key,
  mutate,
} from '../booking/services/store.js';
const router = Router();
router.post(
  '/me/bookings/:code/mock-payments',
  endpoint('CUSTOMER', async (req, user) => {
    const k = key(req),
      result = req.body?.result ?? 'SUCCESS';
    const method = req.body?.paymentMethod ?? null;
    // Legacy simulations supplied a result only.
    check(
      ['MOMO', 'VNPAY', 'CARD'].includes(method) ||
        (method === null && req.body?.result !== undefined),
      'Chọn phương thức thanh toán hợp lệ.',
      400,
      'INVALID_INPUT',
    );
    check(['SUCCESS', 'FAILED'].includes(result), 'Kết quả không hợp lệ.', 400, 'INVALID_INPUT');
    const original = await detail(req.params.code, user);
    return mutate(original.showtimeId, async (db) => {
      const [row] = await sql(db, 'SELECT id FROM bookings WHERE id=? FOR UPDATE', [original.id]);
      const b = await detail(req.params.code, user, db);
      const [old] = await sql(
        db,
        'SELECT simulated_result result, payment_method method FROM payments WHERE booking_id=? AND request_key=?',
        [row.id, k],
      );
      if (old)
        check(old.result === result && old.method === method, 'Khóa đã dùng với kết quả khác.');
      if (old?.result === 'FAILED') return { status: 'FAILED' };
      if (b.status === 'CONFIRMED') return { status: 'SUCCESS', ticketCode: b.ticketCode };
      check(b.status === 'PENDING_PAYMENT', 'Đơn đã hết hạn hoặc bị hủy.');
      const held = await sql(
        db,
        `SELECT s.id FROM booking_items i JOIN showtime_seats s ON s.id=i.showtime_seat_id
 WHERE i.booking_id=? AND s.booking_id=i.booking_id AND s.status='HELD' AND s.hold_expires_at>UTC_TIMESTAMP() ORDER BY s.id FOR UPDATE`,
        [b.id],
      );
      check(held.length && held.length === b.seats.length, 'Ghế đã hết hạn.');
      const payment = await sql(
        db,
        `INSERT INTO payments(booking_id,request_key,amount,status,simulated_result,payment_method)
 SELECT b.id,?,b.total_amount,?,?,? FROM bookings b JOIN showtimes st ON st.id=b.showtime_id
 WHERE b.id=? AND LEAST(b.expires_at,st.start_time)>UTC_TIMESTAMP()`,
        [k, result, result, method, b.id],
      );
      check(payment.affectedRows === 1, 'Đã hết thời gian thanh toán.');
      if (result === 'FAILED') return { status: result };
      const sold = await sql(
        db,
        "UPDATE showtime_seats SET status='BOOKED',hold_expires_at=NULL WHERE booking_id=? AND status='HELD' AND hold_expires_at>UTC_TIMESTAMP()",
        [b.id],
      );
      check(sold.affectedRows === held.length, 'Ghế không còn hợp lệ.');
      const done = await sql(
        db,
        "UPDATE bookings SET status='CONFIRMED',confirmed_at=UTC_TIMESTAMP() WHERE id=? AND expires_at>UTC_TIMESTAMP()",
        [b.id],
      );
      check(done.affectedRows === 1, 'Đơn đã hết hạn.');
      const ticketCode =
        String(randomInt(10_000_000, 100_000_000)) +
        String(randomInt(100_000_000)).padStart(8, '0');
      await sql(
        db,
        'INSERT INTO tickets(booking_id,ticket_code,cinema_name_snapshot,cinema_address_snapshot,room_code_snapshot) VALUES(?,?,?,?,?)',
        [b.id, ticketCode, b.cinemaName, b.cinemaAddress, b.roomCode],
      );
      return { status: result, ticketCode };
    });
  }),
);
for (const staff of [true, false]) {
  const prefix = staff ? '/staff' : '/me',
    role = staff ? 'STAFF' : 'CUSTOMER';
  router.get(
    prefix + '/bookings',
    endpoint(role, async (req, user) => {
      const cinema = req.query.cinemaId;
      check(
        !cinema || (typeof cinema === 'string' && /^\d+$/.test(cinema)),
        'Sai mã rạp.',
        400,
        'INVALID_INPUT',
      );
      return sql(
        pool,
        `SELECT ${showFields},b.booking_code bookingCode,b.total_amount totalAmount,b.expires_at expiresAt,
 (SELECT JSON_ARRAYAGG(i.seat_code_snapshot) FROM booking_items i WHERE i.booking_id=b.id) seatCodes,
 t.ticket_code ticketCode,t.checked_in_at checkedInAt,
 IF(b.status='PENDING_PAYMENT' AND b.expires_at<=UTC_TIMESTAMP(),'EXPIRED',b.status) status
 FROM bookings b JOIN showtimes st ON st.id=b.showtime_id ${joins} LEFT JOIN tickets t ON t.booking_id=b.id
 WHERE ${staff ? 'TRUE' : 'b.user_id=?'} ${cinema ? 'AND c.id=?' : ''} ORDER BY b.id DESC`,
        [...(staff ? [] : [user]), ...(cinema ? [cinema] : [])],
      );
    }),
  );
  router.get(
    prefix + '/tickets/:code',
    endpoint(role, async (req, user) => {
      const [ticket] = await sql(
        pool,
        `SELECT b.id,b.showtime_id showtimeId,b.booking_code bookingCode,t.issued_at issuedAt,p.payment_method paymentMethod,b.total_amount totalAmount,u.full_name customerName,t.ticket_code ticketCode,t.cinema_name_snapshot cinemaName,t.cinema_address_snapshot cinemaAddress,t.room_code_snapshot roomCode,t.checked_in_at checkedInAt,m.title movieTitle,st.start_time startTime
 FROM tickets t JOIN bookings b ON b.id=t.booking_id JOIN users u ON u.id=b.user_id JOIN showtimes st ON st.id=b.showtime_id JOIN movies m ON m.id=st.movie_id
 LEFT JOIN payments p ON p.booking_id=b.id AND p.status='SUCCESS'
 WHERE t.ticket_code=? AND b.status='CONFIRMED' ${staff ? '' : 'AND b.user_id=?'}`,
        staff ? [req.params.code] : [req.params.code, user],
      );
      check(ticket, 'Không tìm thấy vé.', 404, 'NOT_FOUND');
      ticket.seats = await sql(
        pool,
        `SELECT s.seat_id seatId, i.seat_code_snapshot seatCode, i.seat_type_snapshot seatType, i.unit_price price
         FROM booking_items i JOIN showtime_seats s ON s.id=i.showtime_seat_id
         WHERE i.booking_id=? ORDER BY i.id`,
        [ticket.id],
      );
      return ticket;
    }),
  );
}
router.post(
  '/staff/tickets/:code/check-in',
  endpoint('STAFF', async (req, id) => {
    const r = await sql(
      pool,
      `UPDATE tickets t JOIN bookings b ON b.id=t.booking_id SET t.checked_in_at=UTC_TIMESTAMP(),t.checked_in_by=? WHERE t.ticket_code=? AND t.checked_in_at IS NULL AND b.status='CONFIRMED'`,
      [id, req.params.code],
    );
    check(r.affectedRows === 1, 'Vé đã dùng hoặc không hợp lệ.');
    return { checkedIn: true };
  }),
);
export default router;
