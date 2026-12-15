import pool from './src/config/database.js';

async function testDatabase() {
  try {
    const [info] = await pool.query(`
      SELECT
        DATABASE() AS databaseName,
        VERSION() AS mysqlVersion,
        UTC_TIMESTAMP() AS serverTime
    `);

    console.log('Kết nối Aiven thành công!');
    console.table(info);

    const [movies] = await pool.query(`
      SELECT id, title
      FROM movies
    `);

    console.table(movies);

    const [statistics] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM movies) AS movies,
        (SELECT COUNT(*) FROM cinemas) AS cinemas,
        (SELECT COUNT(*) FROM rooms) AS rooms,
        (SELECT COUNT(*) FROM seats) AS seats,
        (SELECT COUNT(*) FROM showtimes) AS showtimes,
        (SELECT COUNT(*) FROM showtime_seats) AS showtimeSeats
    `);

    console.table(statistics);
  } catch (error) {
    console.error('Kết nối thất bại!');
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

testDatabase();
