import express from 'express';
import cors from 'cors';
import { frontendOrigins } from './config/frontendOrigins.js';
import authRoutes from './modules/auth/routes.js';
import discoveryRoutes from './modules/discovery/routes.js';
import cinemaRoutes from './modules/cinema/routes.js';
import bookingRoutes from './modules/booking/routes.js';
import paymentTicketRoutes from './modules/payment-ticket/routes.js';
import reportsRoutes from './modules/reports/routes.js';
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(
    cors({ origin: frontendOrigins, credentials: true }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.get('/api/health', (_req, res) =>
    res.json({ data: { status: 'ok', service: 'cinema-api' } }),
  );
  // M1 sẽ thêm session + CSRF middleware trước các module routers.
  app.use('/api', authRoutes);
  app.use('/api', discoveryRoutes);
  app.use('/api', cinemaRoutes);
  app.use('/api', bookingRoutes);
  app.use('/api', paymentTicketRoutes);
  app.use('/api', reportsRoutes);
  app.use((_req, res) =>
    res
      .status(404)
      .json({
        error: { code: 'NOT_FOUND', message: 'API chưa tồn tại hoặc chưa được triển khai.' },
      }),
  );
  app.use((err, _req, res, _next) => {
    const status = err.type === 'entity.parse.failed' ? 400 : err.status === 413 ? 413 : 500;
    const code =
      status === 400 ? 'INVALID_JSON' : status === 413 ? 'PAYLOAD_TOO_LARGE' : 'INTERNAL_ERROR';
    res
      .status(status)
      .json({
        error: { code, message: status === 500 ? 'Lỗi máy chủ.' : 'Dữ liệu yêu cầu không hợp lệ.' },
      });
  });
  return app;
}
