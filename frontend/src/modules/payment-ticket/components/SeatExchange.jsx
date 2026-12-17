import { useState } from 'react';
import { api, useData } from '../../booking/api/client.js';
import styles from './SeatExchange.module.css';

const typeLabel = (seat) => seat.seatType === 'VIP' ? 'VIP' : 'Thường';

export default function SeatExchange({ ticket, onChanged }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  if (ticket.checkedInAt || Date.parse(ticket.startTime) <= Date.now()) return null;

  return (
    <div className={styles.exchange}>
      {open ? (
        <SeatPicker
          ticket={ticket}
          close={() => setOpen(false)}
          done={(seats, message) => {
            onChanged(seats);
            setNotice(message);
            setOpen(false);
          }}
        />
      ) : (
        <>
          {notice && <p role="status">{notice}</p>}
          <button type="button" onClick={() => setOpen(true)}>Đổi ghế</button>
        </>
      )}
    </div>
  );
}

function SeatPicker({ ticket, close, done }) {
  const { data, error, reload } = useData('/showtimes/' + ticket.showtimeId + '/seats', true);
  const [source, setSource] = useState(ticket.seats[0].seatId);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState('');
  const from = ticket.seats.find(s => s.seatId === source);
  const seats = data?.seats ?? [];
  const eligible = s => s.status === 'AVAILABLE' && s.seatType === from?.seatType;
  const to = seats.find(s => s.seatId === target && eligible(s));
  const row = Math.min(...seats.map(s => s.rowNo));
  const col = Math.min(...seats.map(s => s.colNo));

  async function submit() {
    if (!from || !to || busy) return;
    setBusy(true);
    setWarning('');
    try {
      const result = await api('/me/bookings/' + encodeURIComponent(ticket.bookingCode) + '/change-seat',
        { fromSeatId: source, toSeatId: target });
      done(result.seats, 'Đã đổi ghế ' + from.seatCode + ' sang ' + to.seatCode + '.');
    } catch (err) {
      setWarning(err.message);
      setTarget(null);
      reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.panel}>
      <label>Ghế muốn đổi
        <select disabled={busy} value={source} onChange={event => {
          setSource(event.target.value);
          setTarget(null);
          setWarning('');
        }}>
          {ticket.seats.map(s => (
            <option key={s.seatId} value={s.seatId}>{s.seatCode} · {typeLabel(s)}</option>
          ))}
        </select>
      </label>
      <p>Chọn ghế trống cùng loại. Mã vé và tổng tiền giữ nguyên.</p>
      {error ? <p role="alert">{error}</p> : !data ? <p>Đang tải sơ đồ ghế…</p> : (
        <>
          <div className={styles.screen}>Màn hình</div>
          <div className={styles.map}>
            {seats.map(s => {
              const own = ticket.seats.some(item => item.seatId === s.seatId);
              const reason = own ? 'Trên vé của bạn' : s.status !== 'AVAILABLE' ?
                'Không còn trống' : eligible(s) ? 'Có thể đổi' : 'Khác loại';
              return (
                <button
                  key={s.seatId}
                  type="button"
                  style={{ gridRow: s.rowNo - row + 1, gridColumn: s.colNo - col + 1 }}
                  title={typeLabel(s) + ' · ' + reason}
                  aria-pressed={s === to}
                  disabled={busy || !eligible(s) || own}
                  data-own={own}
                  onClick={() => { setTarget(s.seatId); setWarning(''); }}
                >{s.seatCode}</button>
              );
            })}
          </div>
          <p>Viền xanh là ghế có thể đổi. Ghế màu vàng thuộc vé của bạn.</p>
          {!seats.some(eligible) && <p role="status">Không còn ghế trống cùng loại.</p>}
          {target && !to && <p role="alert">Ghế vừa chọn không còn trống.</p>}
        </>
      )}
      {warning && <p role="alert">{warning}</p>}
      <div className={styles.actions}>
        <button type="button" disabled={busy} onClick={close}>Quay lại</button>
        <button type="button" disabled={busy || !to} onClick={submit}>
          {busy ? 'Đang đổi…' : to ? 'Đổi ' + from.seatCode + ' → ' + to.seatCode : 'Xác nhận đổi ghế'}
        </button>
      </div>
    </div>
  );
}
