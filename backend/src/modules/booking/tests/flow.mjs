import assert from 'node:assert/strict';
// For a disposable fixture only. The harness maps TestUser to a session.
export async function run(base, db) {
  async function call(user, path, body, k = crypto.randomUUID(), status = 200) {
    const r = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(user ? { TestUser: String(user), 'X-CSRF-Token': 'fixture-csrf' } : {}),
        'Content-Type': 'application/json',
        'X-Cinema-Request': '1',
        'Idempotency-Key': k,
      },
      body: JSON.stringify(body),
    });
    const json = await r.json();
    assert.equal(r.status, status, path + ' ' + JSON.stringify(json.error));
    return json.data;
  }
  const denied = await fetch(base + '/bookings', {
    method: 'POST',
    headers: { TestUser: '1', 'X-Cinema-Request': '1' },
  });
  assert.equal((await denied.json()).error.code, 'CSRF_INVALID');
  const [s] = await call(null, '/booking/options?movie=bat-ca-ba-tay&cinema=trung-tam');
  const showtimeId = s.showtimeId,
    path = '/showtimes/' + showtimeId + '/seats';
  const { seats } = await call(null, path);
  assert.equal(seats.length, 40);
  const seatIds = seats.slice(0, 2).map((x) => x.seatId),
    input = { showtimeId, seatIds };
  await call(null, '/bookings', input, 'no-login', 401);
  await call(1, '/bookings', { showtimeId, seatIds: [seatIds[0], seatIds[0]] }, 'dup', 400);
  const b = await call(1, '/bookings', input, 'hold');
  assert.match(b.bookingCode, /^HN[0-9]{12}$/);
  assert.equal(b.bookingCode, (await call(1, '/bookings', input, 'hold')).bookingCode);
  await call(1, '/bookings', { showtimeId, seatIds: [seatIds[0]] }, 'hold', 409);
  await call(2, '/bookings', input, 'other', 409);
  const order = '/me/bookings/' + b.bookingCode,
    pay = order + '/mock-payments';
  await call(2, order, undefined, 'other', 404);
  await call(1, pay, { paymentMethod: 'UNKNOWN' }, 'bad-method', 400);
  await call(1, pay, { result: 'FAILED', paymentMethod: 'CARD' });
  assert.equal((await call(1, order)).expiresAt, b.expiresAt);
  const [p, q] = await Promise.all(
    ['pay1', 'pay2'].map((k) => call(1, pay, { paymentMethod: 'MOMO' }, k)),
  );
  assert.ok(p.ticketCode && p.ticketCode === q.ticketCode);
  assert.match(p.ticketCode, /^[0-9]{16}$/);
  const [[saved]] = await db.query(
    "SELECT request_key FROM payments WHERE status='SUCCESS' AND booking_id=?",
    [b.id],
  );
  await call(1, pay, { paymentMethod: 'VNPAY' }, saved.request_key.toString(), 409);
  const t = '/tickets/' + p.ticketCode;
  const ticket = await call(1, '/me' + t);
  assert.equal(ticket.seats.length, 2);
  assert.equal(ticket.paymentMethod, 'MOMO');
  assert.equal(ticket.bookingCode, b.bookingCode);
  await call(2, '/me' + t, undefined, 'other', 404);
  await call(1, '/staff' + t, undefined, 'other', 403);
  const swap = order + '/change-seat';
  const move = { fromSeatId: seats[1].seatId, toSeatId: seats[2].seatId };
  await call(null, swap, move, 'anonymous', 401);
  await call(2, swap, move, 'wrong-owner', 404);
  await call(1, swap, { ...move, fromSeatId: seats[3].seatId }, 'wrong-source', 409);
  await call(1, swap, { ...move, toSeatId: seats[1].seatId }, 'same', 400);
  await call(1, swap, { ...move, toSeatId: seats.find(x => x.seatType === 'VIP').seatId }, 'vip', 400);
  const [[other]] = await db.query('SELECT id FROM seats WHERE room_id<>? LIMIT 1', [s.roomId]);
  await call(1, swap, { ...move, toSeatId: other.id }, 'other-room', 400);
  const block = await call(2, '/bookings', { showtimeId, seatIds: [move.toSeatId] });
  await call(1, swap, move, 'held', 409);
  assert.deepEqual((await call(1, '/me' + t)).seats, ticket.seats);
  await call(2, '/me/bookings/' + block.bookingCode + '/cancel', {});
  const updated = await call(1, swap, move);
  assert.deepEqual(updated.seats.map(x => x.seatCode), ['A1', 'A3']);
  const fresh = await call(1, '/me' + t);
  assert.equal(fresh.bookingCode, b.bookingCode);
  assert.equal(fresh.ticketCode, ticket.ticketCode);
  assert.equal(fresh.totalAmount, b.totalAmount);
  assert.deepEqual(fresh.seats, updated.seats);
  assert.deepEqual((await call(null, path)).seats.slice(0, 3).map(x => x.status),
    ['BOOKED', 'AVAILABLE', 'BOOKED']);
  const reverse = { fromSeatId: move.toSeatId, toSeatId: move.fromSeatId };
  await call(1, swap, reverse);
  await call(3, '/staff' + t + '/check-in', {});
  await call(1, swap, move, 'checked-in', 409);
  await call(3, '/staff' + t + '/check-in', {}, 'again', 409);
  assert.ok((await call(3, '/staff' + t)).checkedInAt);
  assert.equal((await call(3, '/staff/bookings?cinemaId=' + s.cinemaId)).length, 2);
  assert.equal((await call(1, '/me/bookings'))[0].status, 'CONFIRMED');
  const next = { showtimeId, seatIds: [seats[2].seatId] };
  const a = await call(1, '/bookings', next);
  await call(1, '/me/bookings/' + a.bookingCode + '/cancel', {});
  const race = await Promise.allSettled([1, 2].map((i) => call(i, '/bookings', next)));
  const winners = race.filter((x) => x.status === 'fulfilled');
  assert.equal(winners.length, 1);
  assert.match(race.find((x) => x.status === 'rejected').reason.message, /SEAT_UNAVAILABLE/);
  const win = winners[0].value;
  await db.execute('UPDATE bookings SET expires_at=UTC_TIMESTAMP() WHERE id=?', [win.id]);
  await call(
    race.indexOf(winners[0]) + 1,
    '/me/bookings/' + win.bookingCode + '/mock-payments',
    { result: 'SUCCESS' },
    'late',
    409,
  );
  assert.equal((await call(null, path)).seats[2].status, 'AVAILABLE');
  for (const [i, paymentMethod] of ['VNPAY', 'CARD'].entries()) {
    const extra = await call(1, '/bookings', { showtimeId, seatIds: [seats[3 + i].seatId] });
    const paid = await call(1, '/me/bookings/' + extra.bookingCode + '/mock-payments', {
      paymentMethod,
    });
    const receipt = await call(1, '/me/tickets/' + paid.ticketCode);
    assert.equal(receipt.paymentMethod, paymentMethod);
    assert.equal(receipt.bookingCode, extra.bookingCode);
  }
  // Two paid tickets compete for the same free seat. Only the winner may release a seat.
  const buyers = await Promise.all([1, 2].map(async user => {
    const held = await call(user, '/bookings', { showtimeId, seatIds: [seats[4 + user].seatId] });
    const url = '/me/bookings/' + held.bookingCode;
    await call(user, url + '/mock-payments', { paymentMethod: 'CARD' });
    return { user, url, fromSeatId: seats[4 + user].seatId };
  }));
  const toSeatId = seats[7].seatId;
  const attempts = await Promise.allSettled(buyers.map(({ user, url, fromSeatId }) =>
    call(user, url + '/change-seat', { fromSeatId, toSeatId })));
  assert.equal(attempts.filter(x => x.status === 'fulfilled').length, 1);
  assert.match(attempts.find(x => x.status === 'rejected').reason.message, /SEAT_UNAVAILABLE/);
  const map = (await call(null, path)).seats;
  for (const [i, buyer] of buyers.entries()) {
    const won = attempts[i].status === 'fulfilled';
    const current = await call(buyer.user, buyer.url);
    assert.equal(current.seats[0].seatId, won ? toSeatId : buyer.fromSeatId);
    assert.equal(map[5 + i].status, won ? 'AVAILABLE' : 'BOOKED');
  }
  await db.execute('UPDATE showtimes SET start_time=UTC_TIMESTAMP()-INTERVAL 1 MINUTE WHERE id=?',
    [showtimeId]);
  const winner = buyers[attempts.findIndex(x => x.status === 'fulfilled')];
  await call(winner.user, winner.url + '/change-seat',
    { fromSeatId: toSeatId, toSeatId: winner.fromSeatId }, 'late-swap', 409);
  assert.equal((await call(winner.user, winner.url)).seats[0].seatId, toSeatId);
  const [savedSeats] = await db.execute(
    'SELECT status FROM showtime_seats WHERE showtime_id=? AND seat_id=?', [showtimeId, toSeatId]);
  assert.equal(savedSeats[0].status, 'BOOKED');
  console.log('PASS seat exchange, ownership, type, availability, contention, check-in, rollback');
  console.log('PASS booking, contention, expiry, payment, authorization, tickets, check-in');
}
