import 'dotenv/config';
import { createApp } from './app.js';
const port = Number(process.env.PORT || 3000);
createApp().listen(port, () => console.log('Cinema API listening on port ' + port));
import { startExpiryWorker } from './modules/booking/services/store.js';
startExpiryWorker();
