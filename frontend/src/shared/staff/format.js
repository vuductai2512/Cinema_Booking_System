const zone = 'Asia/Ho_Chi_Minh';
const datetime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: zone });
const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const numbers = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

export const formatTime = value => datetime.format(new Date(value));
export const formatMoney = value => money.format(value);
export const formatNumber = value => numbers.format(value);
export const percent = value => formatNumber(value) + '%';
export const vnInputTime = (value = Date.now()) => new Date(+new Date(value) + 7 * 3600000).toISOString().slice(0,16);
export const fromVnInput = value => new Date(value + ':00+07:00').toISOString();
