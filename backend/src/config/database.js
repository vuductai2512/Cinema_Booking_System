import 'dotenv/config';
import { db } from '../shared/mysql.js';

// Keep the existing booking imports on the same pool as auth and discovery.
// Resolve after the caller has configured its environment (including test schemas).
export default {
  execute: (...args) => db().execute(...args),
  query: (...args) => db().query(...args),
  getConnection: () => db().getConnection(),
  end: () => db().end(),
};
