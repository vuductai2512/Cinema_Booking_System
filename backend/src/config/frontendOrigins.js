const configured = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const local = ['http://localhost:5173', 'http://127.0.0.1:5173'];

export const frontendOrigins =
  process.env.NODE_ENV !== 'production' && local.includes(configured) ? local : [configured];
