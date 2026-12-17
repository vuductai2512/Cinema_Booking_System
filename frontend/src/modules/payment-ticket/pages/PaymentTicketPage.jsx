import { cinemaAddress } from '../../../shared/cinemaDisplay.js';
import SeatExchange from '../components/SeatExchange.jsx';
import Receipt, { methods } from '../Receipt.jsx';
import Steps from '../../booking/components/Steps.jsx';
import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useData, api, money, date } from '../../booking/api/client.js';
import '../../booking/style.css';
function Info({ b }) {
  return (
    <>
      <h1>{b.movieTitle}</h1>
      <p>
        {b.cinemaName} · {cinemaAddress(b.cinemaAddress)}
      </p>
      <h2>
        {b.roomCode} · {date(b.startTime)}
      </h2>
      <p>
        {b.customerName} {b.customerEmail}
      </p>
      {b.seats.map((s) => (
        <p key={s.seatCode}>
          {s.seatCode} · {money(s.price)}
        </p>
      ))}
      <div className="line total">
        <span>Tổng tiền</span>
        <strong>{money(b.totalAmount)}</strong>
      </div>
    </>
  );
}
const labels = {
  CONFIRMED: 'Đã thanh toán',
  CANCELLED: 'Đã hủy',
  EXPIRED: 'Đã hết hạn',
  PENDING_PAYMENT: 'Chờ thanh toán',
};
export function Checkout() {
  const { code } = useParams();
  return <Order key={code} code={code} />;
}
function Order({ code }) {
  const [method, choose] = useState('MOMO');
  const path = '/me/bookings/' + encodeURIComponent(code);
  const { data: b, at, error, reload } = useData(path);
  const [now, tick] = useState(Date.now()),
    [busy, lock] = useState(false),
    [message, say] = useState('');
  const nav = useNavigate(),
    ref = useRef();
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  if (!b) return <p>{error || 'Đang tải…'}</p>;
  const left = Math.max(
    0,
    Math.ceil((Date.parse(b.expiresAt) - Date.parse(b.serverNow) + at - Math.max(now, at)) / 1000),
  );
  async function send(cancel = false) {
    if (busy) return;
    const action = cancel ? 'cancel' : method;
    lock(true);
    if (ref.current?.action !== action) ref.current = { action, key: crypto.randomUUID() };
    try {
      const r = await api(
        path + (cancel ? '/cancel' : '/mock-payments'),
        cancel ? {} : { paymentMethod: method },
        ref.current.key,
      );
      ref.current = null;
      if (cancel) nav('/booking?showtimeId=' + b.showtimeId);
      else if (r.ticketCode) nav('/ticket/' + r.ticketCode, { replace: true });
      else say('Thanh toán thất bại. Bạn có thể thử lại trong thời gian còn lại.');
    } catch (e) {
      say(e.message);
      reload();
    } finally {
      lock(false);
    }
  }
  return (
    <div className="tc tcDetail">
      <Steps current={1} />
      <small>Mã hóa đơn · {b.bookingCode}</small>
      <section>
        <Info b={b} />
        {b.status === 'PENDING_PAYMENT' && left > 0 ? (
          <>
            <h2 className="clock">
              Còn {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
            </h2>
            <fieldset className="payChoices" disabled={busy}>
              <legend>Phương thức thanh toán</legend>
              {Object.entries(methods).map(([id, name]) => (
                <label key={id}>
                  <input
                    type="radio"
                    name="payment"
                    value={id}
                    checked={method === id}
                    onChange={() => choose(id)}
                  />
                  <span>{name}</span>
                  <b aria-hidden="true">
                    {id === 'CARD' ? 'ATM' : id === 'MOMO' ? 'MoMo' : 'VNPAY'}
                  </b>
                </label>
              ))}
            </fieldset>
            <p className="payHint">Giao dịch này không trừ tiền thật.</p>
            <button className="payNow" disabled={busy} onClick={() => send()}>
              {busy ? 'Đang xử lý…' : 'Thanh toán'}
            </button>
            <button className="releaseHold" disabled={busy} onClick={() => send(true)}>
              Hủy giữ ghế
            </button>
          </>
        ) : (
          <p>{b.status === 'PENDING_PAYMENT' ? 'Đã hết hạn' : labels[b.status]}</p>
        )}
        <p role="alert">{message}</p>
        {b.ticketCode && <Link to={'/ticket/' + b.ticketCode}>Xem vé</Link>}{' '}
        <Link to="/">Về trang chủ</Link>
      </section>
    </div>
  );
}
export function Ticket({ staff = false, value }) {
  const { code } = useParams();
  const path = (staff ? '/staff' : '/me') + '/tickets/' + encodeURIComponent(value || code);
  const { data: b, error, reload } = useData(path);
  const [message, say] = useState(''),
    [busy, lock] = useState(false);
  async function scan() {
    lock(true);
    try {
      await api(path + '/check-in', {});
      say('Soát vé thành công.');
    } catch (e) {
      say(e.message);
    } finally {
      reload();
      lock(false);
    }
  }
  return (
    <div className="tc tcDetail">
      <section>
        {b ? (
          <>
            {!staff && <Steps current={2} />}
            <small>Vé điện tử</small>

            <Info b={b} />
            {!staff && <SeatExchange key={b.ticketCode} ticket={b} onChanged={reload} />}
            <Receipt ticket={b} />
            {b.checkedInAt ? (
              <p>Vé đã dùng lúc {date(b.checkedInAt)}</p>
            ) : staff ? (
              <button disabled={busy} onClick={scan}>
                Xác nhận soát vé
              </button>
            ) : (
              <p>Vé chưa sử dụng</p>
            )}
            <p role="status">{message}</p>
          </>
        ) : (
          error || 'Đang tải…'
        )}
      </section>
      {!staff && <Link to="/my-tickets">Vé của tôi</Link>}
    </div>
  );
}
export function History({ staff = false }) {
  const [cinema, set] = useState(''),
    [code, search] = useState('');
  const { data, error } = useData(
    staff
      ? '/staff/bookings' + (cinema ? '?cinemaId=' + encodeURIComponent(cinema) : '')
      : '/me/bookings',
  );
  return (
    <div className="tc tcDetail">
      <h1>{staff ? 'Tra cứu và soát vé' : 'Đơn của tôi'}</h1>
      {staff && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              search(e.target.elements.ticket.value.trim());
            }}
          >
            <input name="ticket" placeholder="Nhập mã vé" required />
            <button>Tra cứu</button>
          </form>
          {code && <Ticket staff value={code} key={code} />}
          <label>
            Mã số cơ sở{' '}
            <input type="number" min="1" value={cinema} onChange={(e) => set(e.target.value)} />
          </label>
        </>
      )}
      {error ||
        data?.map((b) => (
          <section key={b.bookingCode}>
            <strong>
              {b.movieTitle} · {b.cinemaName} · {date(b.startTime)}
            </strong>
            <p>
              {b.bookingCode} · {money(b.totalAmount)} · {labels[b.status]}
            </p>
            {b.ticketCode ? (
              staff ? (
                <button
                  onClick={() => {
                    search(b.ticketCode);
                    window.scrollTo(0, 0);
                  }}
                >
                  Tra vé {b.ticketCode}
                </button>
              ) : (
                <Link to={'/ticket/' + b.ticketCode}>Xem vé</Link>
              )
            ) : (
              !staff &&
              b.status === 'PENDING_PAYMENT' && (
                <Link to={'/payment/' + b.bookingCode}>Tiếp tục</Link>
              )
            )}
          </section>
        ))}
      {data?.length === 0 && <p>Chưa có đơn.</p>}
    </div>
  );
}
