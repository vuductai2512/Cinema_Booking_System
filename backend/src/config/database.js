import mysql from 'mysql2/promise';
import fs from 'node:fs';
import 'dotenv/config';

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  connectTimeout: 20000,

  timezone: 'Z',
  supportBigNumbers: true,
  bigNumberStrings: true,

  ssl: {
    ca: fs.readFileSync(new URL('../../cert/ca.pem', import.meta.url)),
    rejectUnauthorized: true,
  },
});

pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

export default pool;
