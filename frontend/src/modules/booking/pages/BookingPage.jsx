import { cinemaAddress, isPublicMovie } from '../../../shared/cinemaDisplay.js';
import Steps from '../components/Steps.jsx';
import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, useData, date, money } from '../api/client.js';
import '../style.css';
export default function BookingPage() {
  const [params] = useSearchParams();
  const id = params.get('showtimeId') || '';
  return (
    <div className="tc">
      <Steps current={0} />
      {/^\d+$/.test(id) ? <MapView key={id} id={id} /> : <Options id={id} />}
    </div>
  );
}
function Options({ id }) {
  const match = id.match(/^demo-(.+)-(trung-tam|riverside)-\d{4}-\d\d-\d\d-\d{4}$/);
  const { data, error } = useData(
    match ? '/booking/options?movie=' + encodeURIComponent(match[1]) + '&cinema=' + match[2] : null,
  );
  const options = data?.filter((show) => isPublicMovie(show.movieTitle));
  return (
    <>
      <h1>Chọn suất chiếu</h1>
      <p>
        {match
          ? 'Chọn một suất còn mở bán để xem sơ đồ ghế.'
          : 'Hãy chọn phim và rạp từ trang chủ.'}
      </p>
      {error ||
        options?.map((s) => (
          <Link className="entry" key={s.showtimeId} to={'/booking?showtimeId=' + s.showtimeId}>
            {s.movieTitle} · {s.cinemaName} · {s.roomCode} · {date(s.startTime)}
          </Link>
        ))}
      {options?.length === 0 && <p>Chưa có lịch chiếu sắp tới tại rạp này.</p>}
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
  const items = mine ? seats.filter((x) => x.bookingCode === mine.bookingCode) : selected;
  const prices = [...new Map(seats.map((x) => [x.seatType, x.price])).entries()];
  const names = {
    AVAILABLE: 'Còn trống',
    HELD: 'Đang giữ',
    MY_HELD: 'Bạn đang giữ',
    BOOKED: 'Đã bán',
  };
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
      <div className="tcTitle">
        <div>
          <h1>{s.movieTitle}</h1>
          <p>
            {s.cinemaName} · {cinemaAddress(s.cinemaAddress)}
          </p>
        </div>
        <Link to="/my-tickets">Vé của tôi →</Link>
      </div>
      <div className="layout">
        <section className="hall">
          <div className="line">
            <h2>{s.roomName}</h2>
            <strong>{date(s.startTime)}</strong>
          </div>
          <div className="screen">Màn hình</div>
          <div className="seatScroll">
            <div className="grid">
              {seats.map((x) => {
                const on = selected.includes(x);
                return (
                  <button
                    key={x.seatId}
                    style={{ gridRow: x.rowNo - minRow + 1, gridColumn: x.colNo - minCol + 1 }}
                    className={x.seatType + ' ' + x.status}
                    disabled={busy || !!mine || x.status !== 'AVAILABLE'}
                    title={
                      x.seatCode +
                      ' · ' +
                      money(x.price) +
                      ' · ' +
                      (on ? 'Đang chọn' : names[x.status])
                    }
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
        <section className="summary">
          <h2>Thông tin đặt vé</h2>
          {prices.map(([type, price]) => (
            <div className="line" key={type}>
              <span>Ghế {type === 'VIP' ? 'VIP' : 'thường'}</span>
              <strong>{money(price)}</strong>
            </div>
          ))}
          <div className="seatList">
            <strong>
              {mine ? 'Ghế đang giữ' : 'Ghế đã chọn'} ({items.length})
            </strong>
            {items.length ? (
              <div>
                {items.map((x) => (
                  <span key={x.seatId}>{x.seatCode}</span>
                ))}
              </div>
            ) : (
              <p>Chọn ghế trên sơ đồ để xem tổng tiền.</p>
            )}
          </div>
          <div className="line total" aria-live="polite">
            <span>Tổng tiền</span>
            <strong>{money(items.reduce((a, x) => a + Number(x.price), 0))}</strong>
          </div>
          {mine ? (
            <Link className="continue" to={'/payment/' + mine.bookingCode}>
              Tiếp tục thanh toán
            </Link>
          ) : (
            <button
              disabled={busy || !selected.length || picked.length !== selected.length}
              onClick={submit}
            >
              {busy ? 'Đang giữ ghế…' : 'Giữ ghế và tiếp tục'}
            </button>
          )}
          {picked.length !== selected.length && (
            <button onClick={() => set(selected.map((x) => x.seatId))}>
              Ghế vừa thay đổi. Xác nhận lại lựa chọn
            </button>
          )}
          {notice && <p role="alert">{notice}</p>}
          <p className="hint">Thời gian giữ ghế tối đa 5 phút, đến khi suất chiếu bắt đầu.</p>
        </section>
      </div>
    </>
  );
}
