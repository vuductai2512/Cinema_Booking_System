import { ticketPrice } from '../../../shared/ticket-price.js';
import { frontendOrigins } from '../../../config/frontendOrigins.js';
import pool from '../../../config/database.js';
import { randomInt } from 'node:crypto';

export function check(ok, message, status = 409, code = 'CONFLICT') {
  if (!ok) throw Object.assign(new Error(message), { http: status, code });
}
export async function sql(db, query, args = []) {
  return (await db.execute(query, args))[0];
}
export function endpoint(role, fn) {
  return async (req, res, next) => {
    try {
      const id = req.session?.userId ?? req.session?.user?.id;
      if (role) check(id, 'Bạn cần đăng nhập.', 401, 'LOGIN_REQUIRED');
      if (role) {
        const [user] = await sql(pool, 'SELECT role FROM users WHERE id=?', [id]);
        const allowed = role === 'CUSTOMER' ? ['CUSTOMER', 'STAFF'] : [role];
        check(allowed.includes(user?.role), 'Không đủ quyền.', 403, 'FORBIDDEN');
      }
      if (req.method === 'POST') {
        const origin = req.get('Origin');
        check(
          (!origin || frontendOrigins.includes(origin)) && req.get('X-Cinema-Request') === '1',
          'Yêu cầu không hợp lệ.',
          403,
          'FORBIDDEN',
        );
      }
      const data = await fn(req, id || null);
      res.set('Cache-Control', 'private, no-store').json({ data });
    } catch (e) {
      if (e.http) return res.status(e.http).json({ error: { code: e.code, message: e.message } });
      if (e.code === 'ER_DUP_ENTRY')
        return res.status(409).json({ error: { code: 'CONFLICT', message: 'Yêu cầu trùng.' } });
      next(e);
    }
  };
}
export function key(req) {
  const k = req.get('Idempotency-Key');
  check(k && /^[!-~]{1,128}$/.test(k), 'Thiếu khóa yêu cầu.', 400, 'INVALID_KEY');
  return k;
}
export function selection(body) {
  const { showtimeId, seatIds } = body || {};
  const valid = (x) =>
    typeof x === 'string' && /^[1-9]\d{0,19}$/.test(x) && BigInt(x) <= 18446744073709551615n;
  check(
    valid(showtimeId) &&
      Array.isArray(seatIds) &&
      seatIds.length > 0 &&
      seatIds.length < 65535 &&
      seatIds.every(valid) &&
      new Set(seatIds).size === seatIds.length,
    'Suất hoặc ghế không hợp lệ.',
    400,
    'INVALID_INPUT',
  );
  return { showtimeId, seatIds: [...seatIds].sort() };
}
export const showFields = `st.id showtimeId, st.start_time startTime,m.title movieTitle,
 c.id cinemaId,c.name cinemaName,c.address cinemaAddress,c.code cinemaCode,
 r.id roomId,r.name roomName,r.code roomCode`;
export const joins = ` JOIN movies m ON m.id=st.movie_id JOIN rooms r ON r.id=st.room_id JOIN cinemas c ON c.id=r.cinema_id `;
export async function detail(code, user, db = pool) {
  const [b] = await sql(
    db,
    `SELECT ${showFields}, b.id,b.booking_code bookingCode,b.total_amount totalAmount,b.expires_at expiresAt,
 IF(b.status='PENDING_PAYMENT' AND b.expires_at<=UTC_TIMESTAMP(),'EXPIRED',b.status) status,
 u.full_name customerName,u.email,t.ticket_code ticketCode,UTC_TIMESTAMP() serverNow FROM bookings b
 JOIN users u ON u.id=b.user_id LEFT JOIN tickets t ON t.booking_id=b.id
 JOIN showtimes st ON st.id=b.showtime_id ${joins} WHERE b.booking_code=? AND b.user_id=?`,
    [code, user],
  );
  check(b, 'Không tìm thấy đơn.', 404, 'NOT_FOUND');
  b.seats = await sql(
    db,
    `SELECT s.seat_id seatId,i.seat_code_snapshot seatCode,i.unit_price price,i.seat_type_snapshot seatType
 FROM booking_items i JOIN showtime_seats s ON s.id=i.showtime_seat_id WHERE i.booking_id=? ORDER BY i.id`,
    [b.id],
  );
  return {
    ...b,
    cinema: { id: b.cinemaId, name: b.cinemaName, code: b.cinemaCode, address: b.cinemaAddress },
    room: { id: b.roomId, name: b.roomName, code: b.roomCode },
  };
}
// Serialize mutations for one showtime. Expiry commits even when the requested action is refused.
export async function mutate(id, action) {
  for (let attempt = 0; ; attempt++) {
    const db = await pool.getConnection();
    try {
      await db.beginTransaction();
      const [st] = await sql(db, 'SELECT id,start_time FROM showtimes WHERE id=? FOR UPDATE', [id]);
      check(st, 'Không có suất này.', 404, 'NOT_FOUND');
      const expired = await sql(
        db,
        "SELECT id FROM bookings WHERE showtime_id=? AND status='PENDING_PAYMENT' AND expires_at<=UTC_TIMESTAMP() ORDER BY id FOR UPDATE",
        [id],
      );
      for (const b of expired) await release(db, b.id, 'EXPIRED');
      await db.query('SAVEPOINT after_cleanup');
      let result;
      try {
        result = await action(db, st);
      } catch (e) {
        if (e.http) {
          await db.query('ROLLBACK TO SAVEPOINT after_cleanup');
          await db.commit();
        }
        throw e;
      }
      await db.commit();
      return result;
    } catch (e) {
      await db.rollback();
      if (attempt >= 2 || !['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT'].includes(e.code)) throw e;
    } finally {
      db.release();
    }
  }
}
export async function release(db, id, status) {
  await sql(
    db,
    "UPDATE showtime_seats SET status='AVAILABLE',booking_id=NULL,hold_expires_at=NULL WHERE booking_id=? AND status='HELD' ORDER BY id",
    [id],
  );
  await sql(db, "UPDATE bookings SET status=? WHERE id=? AND status='PENDING_PAYMENT'", [
    status,
    id,
  ]);
}
export async function hold(user, body, k) {
  const { showtimeId, seatIds } = selection(body);
  const code = await mutate(showtimeId, async (db, showtime) => {
    const [old] = await sql(
      db,
      'SELECT booking_code FROM bookings WHERE user_id=? AND request_key=? FOR UPDATE',
      [user, k],
    );
    if (old) {
      const b = await detail(old.booking_code, user, db);
      check(
        String(b.showtimeId) === showtimeId &&
          b.seats
            .map((s) => String(s.seatId))
            .sort()
            .join() === seatIds.join(),
        'Khóa yêu cầu đã dùng cho đơn khác.',
      );
      return b.bookingCode;
    }
    const [pending] = await sql(
      db,
      "SELECT id FROM bookings WHERE user_id=? AND showtime_id=? AND status='PENDING_PAYMENT' FOR UPDATE",
      [user, showtimeId],
    );
    check(!pending, 'Bạn đã giữ ghế. Hãy tiếp tục thanh toán hoặc hủy đơn cũ.');
    const seats = await sql(
      db,
      `SELECT id,status,seat_code_snapshot,seat_type_snapshot,unit_price FROM showtime_seats WHERE showtime_id=? AND seat_id IN (${seatIds.map(() => '?').join()}) ORDER BY id FOR UPDATE`,
      [showtimeId, ...seatIds],
    );
    check(seats.length === seatIds.length, 'Ghế sai suất.', 400, 'INVALID_SEATS');
    check(
      seats.every((s) => s.status === 'AVAILABLE'),
      'Ghế vừa được giữ hoặc bán.',
      409,
      'SEAT_UNAVAILABLE',
    );
    const items = seats.map((seat) => ({
      ...seat,
      price: ticketPrice(showtime.start_time, seat.seat_type_snapshot, seat.unit_price),
    }));
    const code = 'HN' + randomInt(100_000_000_000, 1_000_000_000_000);
    const result = await sql(
      db,
      `INSERT INTO bookings(booking_code,user_id,showtime_id,status,total_amount,expires_at,request_key)
 SELECT ?,?,id,'PENDING_PAYMENT',?,LEAST(start_time,UTC_TIMESTAMP()+INTERVAL 5 MINUTE),? FROM showtimes WHERE id=? AND start_time>UTC_TIMESTAMP()`,
      [code, user, items.reduce((sum, item) => sum + item.price, 0), k, showtimeId],
    );
    check(result.affectedRows === 1, 'Suất đã bắt đầu.');
    const ids = seats.map((s) => s.id);
    const list = ids.map(() => '?').join();
    // Save the same prices used for the total, including mixed STANDARD/VIP orders.
    await db.query(
      `INSERT INTO booking_items(booking_id,showtime_id,showtime_seat_id,seat_code_snapshot,seat_type_snapshot,unit_price)
       VALUES ?`,
      [
        items.map((item) => [
          result.insertId,
          showtimeId,
          item.id,
          item.seat_code_snapshot,
          item.seat_type_snapshot,
          item.price,
        ]),
      ],
    );
    const updated = await sql(
      db,
      `UPDATE showtime_seats s JOIN bookings b ON b.id=? SET s.status='HELD',s.booking_id=b.id,s.hold_expires_at=b.expires_at WHERE s.id IN (${list}) AND s.status='AVAILABLE' AND b.expires_at>UTC_TIMESTAMP()`,
      [result.insertId, ...ids],
    );
    check(updated.affectedRows === ids.length, 'Không giữ được toàn bộ ghế.');
    return code;
  });
  return detail(code, user);
}
export function startExpiryWorker() {
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      const rows = await sql(
        pool,
        "SELECT DISTINCT showtime_id FROM bookings WHERE status='PENDING_PAYMENT' AND expires_at<=UTC_TIMESTAMP() LIMIT 100",
      );
      for (const row of rows) await mutate(row.showtime_id, async () => {});
    } catch (e) {
      console.error('Expiry worker', e.code);
    } finally {
      busy = false;
    }
  }, 15000);
  timer.unref();
}
