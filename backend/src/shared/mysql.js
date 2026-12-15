import { readFileSync } from 'node:fs';
import mysql from 'mysql2/promise';

let pool;

export function db() {
  if (pool) return pool;
  const keyPath = process.env.DB_SERVER_PUBLIC_KEY_PATH;
  const caPath = process.env.DB_TLS_CA_PATH ||
    (process.env.DB_SSL === 'true' ? new URL('../../cert/ca.pem', import.meta.url) : undefined);
  pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME || 'cinema_local',
    user: process.env.DB_USER || 'cinema_dev',
    password: process.env.DB_PASSWORD || '',
    serverPublicKey: keyPath ? readFileSync(keyPath) : undefined,
    ssl: caPath ? { ca: readFileSync(caPath), rejectUnauthorized: true } : undefined,
    charset: 'utf8mb4',
    timezone: 'Z',
    dateStrings: ['DATE'],
    supportBigNumbers: true,
    bigNumberStrings: true,
    connectionLimit: 8,
    queueLimit: 32,
    connectTimeout: 15000,
  });
  // mysql2 timezone handles JS dates, while MySQL session time controls CURRENT_TIMESTAMP.
  pool.on('connection', connection => {
    connection.query("SET time_zone = '+00:00'", error => {
      if (error) connection.destroy();
    });
  });
  return pool;
}

export async function transaction(operation) {
  const connection = await db().getConnection();
  try {
    await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await connection.beginTransaction();
    const result = await operation(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
