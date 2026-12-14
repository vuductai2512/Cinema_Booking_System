// Run from backend against a local MySQL test instance. Only a fresh random schema is used.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import mysql from 'mysql2/promise';
import { createApp } from '../src/app.js';
import { db } from '../src/shared/mysql.js';
import { requireStaff } from '../src/shared/staff-session.js';

const schema = 'tacine_test_' + randomUUID().replaceAll('-', '');
const env = process.env;
assert.equal(env.DB_HOST, '127.0.0.1', 'Choose a local test instance with DB_HOST=127.0.0.1');
assert.ok(env.DB_PORT && env.DB_USER && env.DB_PASSWORD, 'Set DB_PORT, DB_USER and DB_PASSWORD for the test process');
Object.assign(env, {
  NODE_ENV: 'test', DB_NAME: schema, FRONTEND_ORIGIN: 'http://127.0.0.1:5173',
  DEMO_STAFF_EMAIL: 'staff@example.test', DEMO_STAFF_PASSWORD: randomUUID(),
});
const admin = await mysql.createConnection({
  host: env.DB_HOST, port: Number(env.DB_PORT), user: env.DB_USER, password: env.DB_PASSWORD,
  serverPublicKey: env.DB_SERVER_PUBLIC_KEY_PATH ? readFileSync(env.DB_SERVER_PUBLIC_KEY_PATH) : undefined,
  ssl: env.DB_TLS_CA_PATH ? { ca: readFileSync(env.DB_TLS_CA_PATH), verifyIdentity: true } : undefined,
  multipleStatements: true, timezone: 'Z',
});
let created = false;
let server;
let cookie = '';
let requests = 0;
async function request(path, method = 'GET', body, expected = 200, origin = env.FRONTEND_ORIGIN) {
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path, {
    method, headers: { origin, cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  assert.ok([expected].flat().includes(response.status), method + ' ' + path + ' ' + response.status + ' ' + result.error?.code);
  if (response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
  requests++;
  return result.error ?? result.data;
}
const day = n => new Date(Date.now() + 7 * 3600000 + n * 86400000).toISOString().slice(0, 10);
const start = (n, time) => new Date(day(n) + 'T' + time + ':00+07:00').toISOString();
const shift = (iso, minutes) => new Date(Date.parse(iso) + minutes * 60000).toISOString();
const sql = async (query, params = []) => (await db().execute(query, params))[0];

try {
  await admin.query('CREATE DATABASE ' + schema + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci');
  created = true;
  for (const file of ['migrations/20261204000000_core_initial.sql', 'migrations/20261210000000_movie_metadata.sql',
    'seeds/local_demo.sql', 'seeds/local_demo.sql']) {
    const script = readFileSync(new URL('../../database/' + file, import.meta.url), 'utf8');
    await admin.query(script.replaceAll('cinema_local', schema));
    assert.equal((await admin.query('SELECT DATABASE() AS name'))[0][0].name, schema);
  }
  assert.equal((await sql('SELECT @@session.time_zone AS zone'))[0].zone, '+00:00');
  for (const [table, count] of Object.entries({ cinemas: 2, rooms: 4, seats: 160, movies: 10 })) {
    assert.equal(Number((await sql('SELECT COUNT(*) AS n FROM ' + table))[0].n), count);
  }
  assert.equal((await sql('SELECT a.id FROM showtimes a JOIN showtimes b ON a.room_id=b.room_id AND a.id<b.id AND a.start_time<b.end_time AND b.start_time<a.end_time')).length, 0);
  assert.equal((await sql('SELECT s.id FROM showtimes s LEFT JOIN showtime_seats x ON x.showtime_id=s.id GROUP BY s.id HAVING COUNT(x.id)<>40')).length, 0);
  console.log('OK schema, migrations, repeat seed, capacities and no overlaps');
  server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  await request('/staff/reports/summary', 'GET', undefined, 401);
  await request('/staff/rooms', 'GET', undefined, 401);
  assert.throws(() => requireStaff({user:{id:'1',role:'CUSTOMER'}}, {}, () => {}), {status:403});
  const credentials = { email: env.DEMO_STAFF_EMAIL, password: env.DEMO_STAFF_PASSWORD };
  await request('/staff/session', 'POST', { ...credentials, password: 'wrong' }, 401);
  const {user} = await request('/staff/session', 'POST', credentials);
  assert.equal(user.role, 'STAFF');
  await request('/staff/movies', 'POST', {}, 403, 'http://other.invalid');
  const { cinemas, genres } = await request('/staff/cinema/options');
  const cinemaId = cinemas[0].id;
  const movie = {code:'TEST', title:'Phim mới', genreId:genres[0].id, durationMinutes:100,
    releaseDate:day(7), description:'Kiểm thử', posterUrl:'/images/test.jpg'};
  await request('/staff/movies', 'POST', {...movie, durationMinutes:0}, 400);
  await request('/staff/movies', 'POST', {...movie, releaseDate:'2026-02-30'}, 400);
  const { id: movieId } = await request('/staff/movies', 'POST', movie, 201);
  await request('/staff/movies', 'POST', movie, 409);
  Object.assign(movie, {title:'Phim sau sửa', genreId:genres[1].id, durationMinutes:110});
  await request('/staff/movies/' + movieId, 'PATCH', movie);
  const details = await request('/movies/' + movieId);
  for (const [key, value] of Object.entries(movie)) assert.equal(details[key], value);
  assert.equal(details.genres, genres[1].name);
  const room = {code:'STUDIO', name:'Phòng A', cinemaId};
  const {id: roomId} = await request('/staff/rooms', 'POST', room, 201);
  await request('/staff/rooms', 'POST', room, 409);
  const other = await request('/staff/rooms', 'POST', {...room, cinemaId:cinemas[1].id}, 201);
  assert.equal((await request('/staff/rooms/' + roomId, 'PATCH', {...room, name:'Phòng B'})).name, 'Phòng B');
  const show = {movieId, roomId, startTime:start(7, '00:00'), standardPrice:90000, vipPrice:105000};
  const shows = '/staff/showtimes';
  await request(shows,'POST', show,409);
  const seats = Array.from({length:40}, (_,i) => {
    const rowLabel = String.fromCharCode(65 + Math.floor(i / 8));
    const seatNumber = i % 8 + 1;
    return {seatCode:rowLabel + seatNumber, seatNumber, rowLabel, seatType:i>=32?'VIP':'STANDARD',
      positionRow:Math.floor(i / 8)+1, positionColumn:seatNumber};
  });
  const layout = '/staff/rooms/' + roomId + '/seats';
  await request(layout,'PUT',{seats});
  await request(layout,'PUT',{seats:[seats[0], seats[0]]},400);
  await request(layout,'PUT',{seats:[seats[0], {...seats[1],seatNumber:1}]},400);
  assert.equal((await request(layout)).seats.length,40);
  await request('/staff/rooms/' + other.id + '/seats','PUT',{seats:seats.slice(0,10)});
  console.log('OK staff access, movies, rooms, seats, validation and duplicates');
  await request(shows,'POST',{...show,startTime:start(-1,'18:00')},400);
  await request(shows,'POST',{...show,startTime:start(6,'23:59')},400);
  await request(shows,'POST',{...show,vipPrice:-1},400);
  const results = await Promise.all([0,1].map(() => request(shows,'POST', show,[201,409])));
  assert.equal(results.filter(r=>r.code==='SHOWTIME_OVERLAP').length,1);
  const first = results.find(r=>r.id);
  assert.equal(first.endTime,shift(show.startTime,110));
  const inventory = await sql('SELECT * FROM showtime_seats WHERE showtime_id=? ORDER BY seat_code_snapshot',[first.id]);
  assert.equal(inventory.length,40);
  assert.equal(inventory.filter(s=>s.seat_type_snapshot==='VIP' && s.unit_price===105000).length,8);
  assert.equal(inventory.filter(s=>s.status==='AVAILABLE' && s.unit_price===90000).length,32);
  await request(shows,'POST',{...show,startTime:shift(show.startTime,109)},409);
  const second = await request(shows,'POST',{...show,startTime:first.endTime},201);
  await request(shows+'/'+second.id,'PATCH',show,409);
  const edited = await request(shows+'/'+second.id,'PATCH',{...show,roomId:other.id,standardPrice:80000});
  assert.equal(Number(edited.capacity),10);
  assert.equal((await sql('SELECT COUNT(*) n FROM showtime_seats WHERE showtime_id=? AND unit_price=80000',[second.id]))[0].n,'10');
  await request(layout,'PUT',{seats},409);
  await request('/staff/rooms/'+roomId,'PATCH',{...room,cinemaId:cinemas[1].id},409);
  await request('/staff/movies/'+movieId,'PATCH',{...movie,durationMinutes:130},409);
  await request('/staff/movies/'+movieId,'PATCH',{...movie,releaseDate:day(8)},409);
  assert.equal((await request('/movies/'+movieId)).releaseDate,day(7));
  const publicPath = '/movies/'+movieId+'/showtimes?cinemaId='+cinemaId+'&date=';
  assert.deepEqual((await request(publicPath+day(7))).map(s=>s.id),[first.id]);
  assert.equal((await request(publicPath+day(6))).length,0);
  console.log('OK concurrent scheduling, adjacent times, room change, prices, locks, public schedule at VN midnight');
  const query = '?from='+day(7)+'&to='+day(7)+'&movieId='+movieId;
  const branchQuery = query+'&cinemaId='+cinemaId;
  const report = (params=branchQuery) => request('/staff/reports/summary'+params);
  assert.equal((await report()).summary.ticketsSold,0);
  const customer = await sql("INSERT INTO users (full_name,email,password_hash) VALUES ('Test','customer@example.test','disabled')");
  for (const [status,items] of [['EXPIRED',[0]],['CANCELLED',[1]],['PENDING_PAYMENT',[2]],['CONFIRMED',[0,32]]]) {
    const amount = items.reduce((sum,i)=>sum+inventory[i].unit_price,0);
    const booking = await sql('INSERT INTO bookings (booking_code,user_id,showtime_id,status,total_amount,expires_at,request_key) VALUES (?,?,?,?,?,UTC_TIMESTAMP()+INTERVAL 5 MINUTE,?)',
      [status,customer.insertId,first.id,status,amount,randomUUID()]);
    for(const i of items) {
      const s = inventory[i];
      await sql('INSERT INTO booking_items (booking_id,showtime_id,showtime_seat_id,seat_code_snapshot,seat_type_snapshot,unit_price) VALUES (?,?,?,?,?,?)',
        [booking.insertId,first.id,s.id,s.seat_code_snapshot,s.seat_type_snapshot,s.unit_price]);
      if(status==='CONFIRMED') await sql("UPDATE showtime_seats SET status='BOOKED',booking_id=? WHERE id=?",[booking.insertId,s.id]);
      if(status==='PENDING_PAYMENT') await sql("UPDATE showtime_seats SET status='HELD',booking_id=?,hold_expires_at=UTC_TIMESTAMP()+INTERVAL 5 MINUTE WHERE id=?",[booking.insertId,s.id]);
    }
    if(status!=='CONFIRMED') assert.equal((await report()).summary.revenue,0);
    else for(const result of ['FAILED','SUCCESS']) {
      await sql('INSERT INTO payments (booking_id,request_key,amount,status,simulated_result) VALUES (?,?,?,?,?)',[booking.insertId,randomUUID(),amount,result,result]);
    }
  }
  await request(shows+'/'+first.id,'PATCH',show,409);
  const data = await report();
  assert.deepEqual(data.summary,{showtimeCount:1,capacity:40,ticketsSold:2,revenue:195000,occupancyRate:5});
  assert.deepEqual(data.days,[{date:day(7), ...data.summary}]);
  assert.deepEqual((await report(query)).summary,{showtimeCount:2,capacity:50,ticketsSold:2,revenue:195000,occupancyRate:4});
  assert.deepEqual(await request('/staff/reports/showtimes'+branchQuery),data.showtimes);
  assert.equal((await request('/staff/reports/revenue'+branchQuery))[0].revenue,195000);
  assert.equal((await request('/staff/reports/occupancy'+branchQuery))[0].occupancyRate,5);
  await request('/staff/reports/summary?from='+day(8)+'&to='+day(7),'GET',undefined,400);
  await request('/staff/reports/summary?from='+day(0)+'&to='+day(366),'GET',undefined,400);
  assert.deepEqual((await report('?from='+day(8)+'&to='+day(8))).summary,{showtimeCount:0,capacity:0,ticketsSold:0,revenue:0,occupancyRate:0});
  console.log('OK reports, filters, status exclusions, payment retry, 2/40 = 5%, 195000 VND, weighted 2/50 = 4%');
  await sql('UPDATE showtimes SET start_time=?,end_time=? WHERE id=?',[new Date(start(-1,'12:00')),new Date(start(-1,'13:50')),first.id]);
  assert.deepEqual(await request(publicPath+day(-1)),[]);
  await request(shows+'/'+first.id,'PATCH',show,409);
  await request('/staff/session','DELETE');
  await request('/staff/reports/summary','GET',undefined,401);
  console.log('OK past shows and logout.',requests,'HTTP checks passed.');
} finally {
  if(server) await new Promise(resolve=>server.close(resolve));
  await db().end();
  if(created) await admin.query('DROP DATABASE ' + schema);
  await admin.end();
}
