import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, useData, date, money } from '../api/client.js';
import '../style.css';
export default function BookingPage() {
  const [params] = useSearchParams();
  const id = params.get('showtimeId') || '';
  return (
    <div className="tc">
      <Link to="/my-tickets">Vé của tôi</Link>
      {/^\d+$/.test(id) ? <MapView key={id} id={id} /> : <Options id={id} />}
    </div>
  );
}
function Options({ id }) {
  const match = id.match(/^demo-(.+)-(trung-tam|riverside)-\d{4}-\d\d-\d\d-\d{4}$/);
  const { data, error } = useData(
    match ? '/booking/options?movie=' + encodeURIComponent(match[1]) + '&cinema=' + match[2] : null,
  );
  return (
    <>
      <h1>Chọn suất chiếu</h1>
      <p>
        {match
          ? 'Trang chủ đang dùng giờ minh họa. Chọn lại suất thực tế bên dưới.'
          : 'Hãy chọn phim và rạp từ trang chủ.'}
      </p>
      {error ||
        data?.map((s) => (
          <Link className="entry" key={s.showtimeId} to={'/booking?showtimeId=' + s.showtimeId}>
            {s.movieTitle} · {s.cinemaName} · {s.roomCode} · {date(s.startTime)}
          </Link>
        ))}
      {data?.length === 0 && <p>Chưa có lịch chiếu sắp tới tại rạp này.</p>}
      <Link to="/">Về trang chủ</Link>
    </>
  );
}
function MapView({ id }) {
  const { data, error, reload } = useData('/showtimes/' + id + '/seats', true);
  const [picked, set] = useState([]),
    [busy, lock] = useState(false),
    [notice, say] = useState('');
  const nav = useNavigate(),
    ref = useRef();
  if (!data) return <p>{error || 'Đang tải sơ đồ ghế…'}</p>;
  const { showtime: s, seats } = data;
  const selected = seats.filter((x) => picked.includes(x.seatId) && x.status === 'AVAILABLE');
  const mine = seats.find((x) => x.bookingCode);
  async function submit() {
    const seatIds = selected.map((x) => String(x.seatId));
    const signature = seatIds.join();
    if (ref.current?.signature !== signature) ref.current = { signature, key: crypto.randomUUID() };
    lock(true);
    try {
      const b = await api('/bookings', { showtimeId: id, seatIds }, ref.current.key);
      nav('/payment/' + b.bookingCode);
    } catch (e) {
      say(e.message);
      reload();
    } finally {
      lock(false);
    }
  }
  const minRow = Math.min(...seats.map((x) => x.rowNo)),
    minCol = Math.min(...seats.map((x) => x.colNo));
  return (
    <>
      <small>01 / 03 · CHỌN GHẾ</small>
      <h1>{s.movieTitle}</h1>
      <p>
        {s.cinemaName} · {s.cinemaAddress}
      </p>
      <h2>
        {date(s.startTime)} · {s.roomName}
      </h2>
      <div className="layout">
        <section>
          <div className="screen">MÀN HÌNH</div>
          <div className="grid">
            {seats.map((x) => {
              const on = selected.includes(x);
              return (
                <button
                  key={x.seatId}
                  style={{ gridRow: x.rowNo - minRow + 1, gridColumn: x.colNo - minCol + 1 }}
                  className={x.seatType + ' ' + x.status}
                  disabled={busy || !!mine || x.status !== 'AVAILABLE'}
                  title={x.seatType + ' · ' + money(x.price) + ' · ' + x.status}
                  aria-pressed={on}
                  onClick={() => {
                    say('');
                    set(on ? picked.filter((i) => i !== x.seatId) : [...picked, x.seatId]);
                  }}
                >
                  {x.seatCode}
                </button>
              );
            })}
          </div>
          {!seats.length && <p>Suất chưa có sơ đồ ghế.</p>}
          <div className="legend">
            {Object.entries({
              AVAILABLE: 'Thường',
              VIP: 'VIP',
              picked: 'Đang chọn',
              MY_HELD: 'Bạn giữ',
              HELD: 'Đang giữ',
              BOOKED: 'Đã bán',
            }).map(([k, v]) => (
              <span key={k}>
                <i className={k} />
                {v}
              </span>
            ))}
          </div>
        </section>
        <section>
          <h2>Đơn của bạn</h2>
          {selected.map((x) => (
            <p key={x.seatId}>
              {x.seatCode} · {x.seatType} · {money(x.price)}
            </p>
          ))}
          <h2>{money(selected.reduce((a, x) => a + x.price, 0))}</h2>
          {mine ? (
            <Link to={'/payment/' + mine.bookingCode}>Tiếp tục thanh toán</Link>
          ) : (
            <button
              disabled={busy || !selected.length || picked.length !== selected.length}
              onClick={submit}
            >
              Giữ ghế và tiếp tục
            </button>
          )}
          {picked.length !== selected.length && (
            <button onClick={() => set(selected.map((x) => x.seatId))}>
              Ghế vừa thay đổi. Xác nhận lại lựa chọn
            </button>
          )}
          <p role="alert">{notice}</p>
        </section>
      </div>
    </>
  );
}
