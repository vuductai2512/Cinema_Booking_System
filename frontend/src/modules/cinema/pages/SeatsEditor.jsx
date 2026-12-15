import { useState } from 'react';
import { RequestStatus, staffWrite, useStaffData } from '../../../shared/staff/StaffArea.jsx';
import styles from '../../../shared/staff/StaffArea.module.css';
import seatsStyles from './SeatsEditor.module.css';

function SeatGrid({ data, onSaved }) {
  const [seats, setSeats] = useState(data.seats);
  const [dimensions, setDimensions] = useState({ rows: 5, columns: 8, vipRows: 1 });
  const [status, setStatus] = useState({ busy: false, error: '', saved: false });
  const rows = Map.groupBy(seats, seat => seat.positionRow);
  const regular = seats.filter(seat => seat.seatType === 'STANDARD').length;
  function generate(event) {
    event.preventDefault();
    const { rows, columns, vipRows } = dimensions;
    if (vipRows > rows) {
      setStatus({ busy: false, saved: false, error: 'Số hàng VIP không thể lớn hơn toàn bộ số hàng.' });
      return;
    }
    setSeats(Array.from({ length: rows * columns }, (_, index) => {
      const positionRow = Math.floor(index / columns) + 1;
      const positionColumn = index % columns + 1;
      const rowLabel = String.fromCharCode(64 + positionRow);
      return {
        seatCode: rowLabel + positionColumn, rowLabel, seatNumber: positionColumn,
        positionRow, positionColumn, seatType: positionRow > rows - vipRows ? 'VIP' : 'STANDARD',
      };
    }));
    setStatus({ busy: false, error: '', saved: false });
  }
  async function save() {
    setStatus({ busy: true, error: '', saved: false });
    try {
      const result = await staffWrite('/staff/rooms/' + data.room.id + '/seats', 'PUT', { seats });
      setSeats(result.data);
      setStatus({ busy: false, error: '', saved: true });
      onSaved();
    } catch (error) {
      setStatus({ busy: false, error: error.message, saved: false });
    }
  }
  return <>
    <h2>Sơ đồ ghế · {data.room.cinemaName} · {data.room.name}</h2>
    <p className={styles.muted}>{regular} ghế thường · {seats.length - regular} ghế VIP · {seats.length} ghế</p>
    {data.editable ? (
      <form className={styles.filter} onSubmit={generate}>
        {[['rows', 'Số hàng', 1, 26], ['columns', 'Ghế mỗi hàng', 1, 30], ['vipRows', 'Số hàng VIP cuối', 0, 26]].map(([name,label,min,max]) =>
          <label key={name}>{label}<input type="number" min={min} max={max} required value={dimensions[name]}
            onChange={event => setDimensions(value => ({ ...value, [name]: Number(event.target.value) }))} /></label>,
        )}
        <button type="submit" className={styles.secondary} disabled={status.busy}>Tạo sơ đồ nháp</button>
      </form>
    ) : <p className={styles.muted}>Phòng đã có suất chiếu nên sơ đồ được khóa.</p>}
    {seats.length > 0 && <div className={seatsStyles.scroller}>
      <div className={seatsStyles.screen}>Màn hình</div>
      {[...rows].map(([row, items]) => <div key={row} className={seatsStyles.row}>
        <strong>{items[0].rowLabel}</strong>
        {items.map(seat => <button key={seat.seatCode} type="button" disabled={!data.editable || status.busy}
          className={seatsStyles.seat} aria-pressed={seat.seatType === 'VIP'}
          aria-label={seat.seatCode + (seat.seatType === 'VIP' ? ', VIP' : ', thường')}
          style={{ gridColumn: seat.positionColumn + 1 }}
          onClick={() => {
            setSeats(value => value.map(item => item.seatCode === seat.seatCode
              ? { ...item, seatType: item.seatType === 'VIP' ? 'STANDARD' : 'VIP' } : item));
            setStatus(value => ({ ...value, saved: false }));
          }}>{seat.seatCode}</button>)}
      </div>)}
    </div>}
    {data.editable && seats.length > 0 && <p className={styles.muted}>Bấm từng ghế để đổi giữa thường và VIP.</p>}
    <RequestStatus error={status.error} />
    {status.saved && <p className={styles.success} role="status">Đã lưu {seats.length} ghế.</p>}
    {data.editable && <button type="button" className={styles.primary} onClick={save} disabled={!seats.length || status.busy}>Lưu sơ đồ ghế</button>}
  </>;
}

export default function SeatsEditor({ roomId, onSaved }) {
  const layout = useStaffData('/staff/rooms/' + roomId + '/seats');
  return <section className={styles.panel} style={{ marginTop: 16 }} aria-label="Cấu hình ghế">
    <RequestStatus loading={layout.loading} error={layout.error} />
    {layout.data && <SeatGrid data={layout.data} onSaved={onSaved} />}
  </section>;
}
