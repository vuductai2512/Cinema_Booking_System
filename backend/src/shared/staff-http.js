export class StaffApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function invalid(message) {
  return new StaffApiError(400, 'VALIDATION_ERROR', message);
}

export function conflict(code, message) {
  return new StaffApiError(409, code, message);
}

export function missing(message) {
  return new StaffApiError(404, 'NOT_FOUND', message);
}

export function origins() {
  if (process.env.FRONTEND_ORIGIN) return [process.env.FRONTEND_ORIGIN];
  return ['http://127.0.0.1:5173', 'http://localhost:5173'];
}

export function checkWriteOrigin(req) {
  const origin = req.get('origin');
  if (origin && !origins().includes(origin)) {
    throw new StaffApiError(403, 'INVALID_ORIGIN', 'Yêu cầu đến từ trang không được phép.');
  }
}

export function textField(value, label, max, optional = false) {
  if (optional && (value == null || value === '')) return null;
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw invalid(label + ' phải có từ 1 đến ' + max + ' ký tự.');
  }
  return value.trim();
}

export function idField(value, label) {
  if (typeof value !== 'string' && !Number.isSafeInteger(value)) throw invalid(label + ' không hợp lệ.');
  const id = String(value);
  if (!/^[1-9]\d{0,19}$/.test(id) || BigInt(id) > 18446744073709551615n) {
    throw invalid(label + ' không hợp lệ.');
  }
  return id;
}

export function integerField(value, label, max) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1 || value > max) {
    throw invalid(label + ' phải là số nguyên dương không quá ' + max + '.');
  }
  return value;
}

export function calendarDate(value, label) {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value)) {
    throw invalid(label + ' phải có dạng YYYY-MM-DD.');
  }
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value) {
    throw invalid(label + ' không hợp lệ.');
  }
  return value;
}

export async function one(connection, sql, params = []) {
  const [rows] = await connection.execute(sql, params);
  return rows[0];
}

export async function list(connection, sql, params = []) {
  const [rows] = await connection.execute(sql, params);
  return rows;
}

export function respond(handler, status = 200) {
  return async (req, res) => res.status(status).json({ data: await handler(req, res) });
}
