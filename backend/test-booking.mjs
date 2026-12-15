import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import mysql from 'mysql2/promise';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import express from 'express';
// Dedicated loopback MySQL fixture. Never use the application's DB credentials here.
const database = 'tv3_test_' + randomBytes(10).toString('hex');
const config = {
  host: '127.0.0.1',
  port: Number(process.env.TEST_DB_PORT || 3306),
  user: process.env.TEST_DB_USER,
  password: process.env.TEST_DB_PASSWORD,
  ...(process.env.TEST_DB_PUBLIC_KEY
    ? { serverPublicKey: fs.readFileSync(process.env.TEST_DB_PUBLIC_KEY, 'utf8') }
    : {}),
  timezone: 'Z',
  bigNumberStrings: true,
  supportBigNumbers: true,
};
if (!config.user || !config.password)
  throw new Error('Set TEST_DB_USER and TEST_DB_PASSWORD for local MySQL.');
const init = await mysql.createConnection({ ...config, multipleStatements: true });
await init.query(
  'CREATE DATABASE ' + database + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci',
);
let server;
try {
  await init.query('USE ' + database);
  for (const file of [
    'migrations/20261204000000_core_initial.sql',
    'migrations/20261210000000_movie_metadata.sql',
    'migrations/20261215020000_payment_method.sql',
    'seeds/local_demo.sql',
  ]) {
    const script = fs
      .readFileSync('../database/' + file, 'utf8')
      .replace(/^CREATE DATABASE .*;\r?$/m, '')
      .replaceAll('cinema_local', database);
    await init.query(script);
  }
  await init.query(
    "INSERT INTO users(full_name,email,password_hash,role) VALUES ('A','a@test','disabled','CUSTOMER'),('B','b@test','disabled','CUSTOMER'),('C','c@test','disabled','STAFF')",
  );
  globalThis.db = mysql.createPool({ ...config, database });
  db.on('connection', (c) => c.query("SET time_zone='+00:00'"));
  registerHooks({
    load(url, context, next) {
      if (url.endsWith('/config/database.js'))
        return { shortCircuit: true, format: 'module', source: 'export default globalThis.db' };
      return next(url, context);
    },
  });
  const app = express();
  app.use((req, res, next) => {
    const id = req.get('TestUser');
    if (id) req.session = { user: { id }, csrfToken: 'fixture-csrf' };
    next();
  });
  app.use((await import('./src/app.js')).createApp());
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  await (
    await import('./src/modules/booking/tests/flow.mjs')
  ).run('http://127.0.0.1:' + server.address().port + '/api', globalThis.db);
} finally {
  server?.close();
  await globalThis.db?.end();
  await init.query('DROP DATABASE ' + database);
  await init.end();
}
