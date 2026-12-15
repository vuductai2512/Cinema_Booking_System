import 'dotenv/config';
import { createApp } from './app.js';
import { startExpiryWorker } from './modules/booking/services/store.js';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
createApp().listen(port, host, () => {
  console.log('Cinema API listening at http://' + host + ':' + port);
  startExpiryWorker();
});
