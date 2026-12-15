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
  assert.equal(b.bookingCode, (await call(1, '/bookings', input, 'hold')).bookingCode);
  await call(1, '/bookings', { showtimeId, seatIds: [seatIds[0]] }, 'hold', 409);
  await call(2, '/bookings', input, 'other', 409);
  const order = '/me/bookings/' + b.bookingCode,
    pay = order + '/mock-payments';
  await call(2, order, undefined, 'other', 404);
  await call(1, pay, { result: 'FAILED' });
  assert.equal((await call(1, order)).expiresAt, b.expiresAt);
  const [p, q] = await Promise.all(
    ['pay1', 'pay2'].map((k) => call(1, pay, { result: 'SUCCESS' }, k)),
  );
  assert.ok(p.ticketCode && p.ticketCode === q.ticketCode);
  const t = '/tickets/' + p.ticketCode;
  assert.equal((await call(1, '/me' + t)).seats.length, 2);
  await call(2, '/me' + t, undefined, 'other', 404);
  await call(1, '/staff' + t, undefined, 'other', 403);
  await call(3, '/staff' + t + '/check-in', {});
  await call(3, '/staff' + t + '/check-in', {}, 'again', 409);
  assert.ok((await call(3, '/staff' + t)).checkedInAt);
  assert.equal((await call(3, '/staff/bookings?cinemaId=' + s.cinemaId)).length, 1);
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
  console.log('PASS booking, contention, expiry, payment, authorization, tickets, check-in');
}
