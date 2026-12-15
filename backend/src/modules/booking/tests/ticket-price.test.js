import test from 'node:test';
import assert from 'node:assert/strict';
import { ticketPrice } from '../../../shared/ticket-price.js';
import { hold } from '../services/store.js';
import pool from '../../../config/database.js';

test('Wednesday follows Vietnam time, for standard seats only', () => {
  for (const base of [85000, 95000]) {
    const price = (time) => ticketPrice(time, 'STANDARD', base);
    assert.equal(price('2026-12-15T16:59:59Z'), base);
    assert.equal(price('2026-12-15T17:00:00Z'), 69000);
    assert.equal(price('2026-12-16T16:59:59Z'), 69000);
    assert.equal(price('2026-12-16T17:00:00Z'), base);
  }
  assert.equal(ticketPrice('2026-12-16T12:00:00Z', 'VIP', 115000), 115000);
});

test('mixed hold saves discounted items and matching booking total', async (t) => {
  let total, rows;
  const connection = {
    beginTransaction() {},
    commit() {},
    rollback() {},
    release() {},
    async execute(sql, args) {
      if (sql.includes('FROM showtimes WHERE id=? FOR UPDATE'))
        return [[{ start_time: new Date('2026-12-16T13:00:00Z') }]];
      if (sql.startsWith('SELECT id,status,'))
        return [
          [
            {
              id: 1,
              status: 'AVAILABLE',
              seat_type_snapshot: 'STANDARD',
              seat_code_snapshot: 'A1',
              unit_price: 95000,
            },
            {
              id: 2,
              status: 'AVAILABLE',
              seat_type_snapshot: 'VIP',
              seat_code_snapshot: 'C3',
              unit_price: 115000,
            },
          ],
        ];
      if (sql.startsWith('INSERT INTO bookings')) {
        total = args[2];
        return [{ insertId: 7, affectedRows: 1 }];
      }
      if (sql.startsWith('UPDATE showtime_seats')) return [{ affectedRows: 2 }];
      return [[]];
    },
    async query(sql, args) {
      if (sql.includes('INSERT INTO booking_items')) rows = args[0];
    },
  };
  t.mock.method(pool, 'getConnection', async () => connection);
  t.mock.method(pool, 'execute', async (sql) =>
    sql.includes('FROM bookings b') ? [[{ id: 7, totalAmount: total }]] : [[]],
  );
  const booking = await hold(3, { showtimeId: '9', seatIds: ['1', '2'] }, 'test');
  assert.equal(booking.totalAmount, 184000);
  assert.deepEqual(rows, [
    [7, '9', 1, 'A1', 'STANDARD', 69000],
    [7, '9', 2, 'C3', 'VIP', 115000],
  ]);
});
