import express from 'express';
import cors from 'cors';
import authRoutes from './modules/auth/routes.js';
import discoveryRoutes from './modules/discovery/routes.js';
import cinemaRoutes from './modules/cinema/routes.js';
import bookingRoutes from './modules/booking/routes.js';
import paymentTicketRoutes from './modules/payment-ticket/routes.js';
import reportsRoutes from './modules/reports/routes.js';
import { StaffApiError, origins } from './shared/staff-http.js';
import { attachSession, verifyCsrf } from './shared/middlewares/auth.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: origins(), credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.get('/api/health', (_req, res) =>
    res.json({ data: { status: 'ok', service: 'cinema-api' } }),
  );
  // M1 gắn session, người dùng và CSRF trước các module.
  app.use('/api', attachSession, verifyCsrf);
  app.use('/api', authRoutes);
  app.use('/api', discoveryRoutes);
  app.use('/api', cinemaRoutes);
  app.use('/api', bookingRoutes);
  app.use('/api', paymentTicketRoutes);
  app.use('/api', reportsRoutes);
  app.use((_req, res) => res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'API chưa tồn tại hoặc chưa được triển khai.' },
  }));
  app.use((err, _req, res, _next) => {
    let issue = err;
    if (err.type === 'entity.parse.failed') issue = new StaffApiError(400, 'INVALID_JSON', 'JSON không hợp lệ.');
    else if (err.status === 413) issue = new StaffApiError(413, 'PAYLOAD_TOO_LARGE', 'Dữ liệu gửi lên quá lớn.');
    else if (err.code === 'ER_DUP_ENTRY') issue = new StaffApiError(409, 'DUPLICATE_CODE', 'Mã đã tồn tại trong phạm vi này.');
    else if (['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT'].includes(err.code)) {
      issue = new StaffApiError(409, 'RETRY_TRANSACTION', 'Dữ liệu đang được cập nhật. Hãy thử lại.');
    } else if (['ECONNREFUSED','ETIMEDOUT','ER_ACCESS_DENIED_ERROR','ER_BAD_DB_ERROR','ER_NO_SUCH_TABLE','ER_BAD_FIELD_ERROR','PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED','ENOENT'].includes(err.code)) {
      issue = new StaffApiError(503, 'DATABASE_UNAVAILABLE', 'MySQL chưa sẵn sàng. Kiểm tra .env và migration.');
    }
    if (!(issue instanceof StaffApiError)) {
      console.error('API error:', err.code ?? err.name);
      issue = new StaffApiError(500, 'INTERNAL_ERROR', 'Lỗi máy chủ.');
    }
    res.status(issue.status).json({ error: { code: issue.code, message: issue.message } });
  });
  return app;
}
