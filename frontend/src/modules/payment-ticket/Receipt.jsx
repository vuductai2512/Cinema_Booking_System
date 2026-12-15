import { money } from '../booking/api/client.js';
import './receipt.css';

export const methods = { MOMO: 'Ví MoMo', VNPAY: 'VNPAY', CARD: 'Thẻ ngân hàng' };

// Interleaved 2 of 5: each pair encodes bars then spaces, with quiet zones on both sides.
const digits = [
  '11221',
  '21112',
  '12112',
  '22111',
  '11212',
  '21211',
  '12211',
  '11122',
  '21121',
  '12121',
];
function Barcode({ code }) {
  if (!/^[0-9]{16}$/.test(code)) return <strong className="receiptLegacy">{code}</strong>;
  const widths = [1, 1, 1, 1];
  for (let i = 0; i < code.length; i += 2) {
    for (let j = 0; j < 5; j++)
      widths.push(Number(digits[code[i]][j]), Number(digits[code[i + 1]][j]));
  }
  widths.push(2, 1, 1);
  let x = 12;
  const bars = widths.map((w, i) => {
    const start = x;
    x += w;
    return i % 2 === 0 ? <rect key={i} x={start} width={w} height="24" /> : null;
  });
  return (
    <figure className="receiptBarcode">
      <svg
        aria-hidden="true"
        viewBox={'0 0 ' + (x + 12) + ' 24'}
        preserveAspectRatio="none"
        fill="#080808"
      >
        {bars}
      </svg>
      <figcaption>{code}</figcaption>
    </figure>
  );
}
export default function Receipt({ ticket }) {
  return (
    <div className="receiptBox">
      <h3>Thông tin thanh toán</h3>
      <div>
        <span>Mã hóa đơn</span>
        <strong>{ticket.bookingCode}</strong>
      </div>
      <div>
        <span>{methods[ticket.paymentMethod] || 'Chưa ghi nhận phương thức'}</span>
        <strong>{money(ticket.totalAmount)}</strong>
      </div>
      <div className="receiptStub">
        <span>Mã vé</span>
        <Barcode code={ticket.ticketCode} />
      </div>
    </div>
  );
}
