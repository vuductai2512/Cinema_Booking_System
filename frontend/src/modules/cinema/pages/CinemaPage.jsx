import { useState } from 'react';
import StaffArea, { RequestStatus, staffWrite, useStaffData } from '../../../shared/staff/StaffArea.jsx';
import styles from '../../../shared/staff/StaffArea.module.css';
import { formatMoney, formatTime, fromVnInput, vnInputTime } from '../../../shared/staff/format.js';
import SeatsEditor from './SeatsEditor.jsx';

const tabs = [['movies', 'Phim'], ['rooms', 'Phòng và ghế'], ['showtimes', 'Suất chiếu']];
const empty = [];

function OptionList({ rows, format = row => row.name }) {
  return rows.map(row => <option key={row.id} value={row.id}>{format(row)}</option>);
}

function Editor({ title, initial, path, fields, onSaved, onCancel, transform = body => body }) {
  const [status, setStatus] = useState({ busy: false, error: '' });
  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setStatus({ busy: true, error: '' });
    try {
      const result = await staffWrite(initial.id ? path + '/' + initial.id : path, initial.id ? 'PATCH' : 'POST', transform(body));
      onSaved(result.data);
    } catch (error) {
      setStatus({ busy: false, error: error.message });
    }
  }
  return (
    <div className={styles.panel}>
      <h2>{title}</h2>
      <form onSubmit={submit} className={styles.form}>
        {fields(initial)}
        <RequestStatus error={status.error} />
        <div className={styles.actions}>
          <button type="submit" className={styles.primary} disabled={status.busy}>Lưu</button>
          {initial.id && <button type="button" className={styles.secondary} onClick={onCancel}>Hủy sửa</button>}
        </div>
      </form>
    </div>
  );
}

function DataTable({ columns, rows, renderRow }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}>{renderRow(row)}</tr>)}</tbody>
      </table>
      {!rows.length && <p className={styles.muted}>Chưa có dữ liệu.</p>}
    </div>
  );
}

function Movies({ options }) {
  const movies = useStaffData('/staff/movies');
  const [editing, setEditing] = useState({});
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState('');
  const fields = initial => <>
    <label>Mã phim<input name="code" defaultValue={initial.code} maxLength={40} required /></label>
    <label>Tên phim<input name="title" defaultValue={initial.title} maxLength={200} required /></label>
    <label>Thể loại<select name="genreId" defaultValue={initial.genreId ?? ''} required>
      <option value="" disabled>Chọn thể loại</option><OptionList rows={options.genres} />
    </select></label>
    <div className={styles.grid}>
      <label>Thời lượng (phút)<input name="durationMinutes" type="number" min={1} max={1440} defaultValue={initial.durationMinutes} required /></label>
      <label>Ngày khởi chiếu<input name="releaseDate" type="date" defaultValue={initial.releaseDate} required /></label>
    </div>
    <label>Đường dẫn poster<input name="posterUrl" defaultValue={initial.posterUrl ?? ''} maxLength={500} placeholder="/images/poster.jpg" /></label>
    <label>Đường dẫn trailer<input name="trailerUrl" type="url" defaultValue={initial.trailerUrl ?? ''} maxLength={500} placeholder="https://..." /></label>
    <label>Mô tả<textarea name="description" defaultValue={initial.description} maxLength={10000} required /></label>
  </>;
  return (
    <div className={styles.split}>
      <Editor key={(editing.id ?? 'new') + ':' + version} title={editing.id ? 'Sửa phim' : 'Thêm phim'} initial={editing}
        path="/staff/movies" fields={fields} transform={body => ({ ...body, durationMinutes: Number(body.durationMinutes) })}
        onCancel={() => setEditing({})} onSaved={() => {
          setEditing({}); setVersion(value => value + 1); setMessage('Đã lưu phim.'); movies.reload();
        }} />
      <div className={styles.panel}>
        <h2>Danh sách phim</h2>
        <RequestStatus loading={movies.loading} error={movies.error} />
        {message && <p className={styles.success} role="status">{message}</p>}
        {movies.data && <DataTable columns={['Phim', 'Thể loại', 'Thời lượng', 'Thao tác']} rows={movies.data} renderRow={movie => <>
          <td><strong>{movie.title}</strong><br />{movie.code}</td>
          <td>{movie.genreName}</td><td>{movie.durationMinutes} phút</td>
          <td><button type="button" className={styles.secondary} onClick={() => setEditing(movie)}>Sửa</button></td>
        </>} />}
      </div>
    </div>
  );
}

function Rooms({ options }) {
  const rooms = useStaffData('/staff/rooms');
  const [editing, setEditing] = useState({});
  const [seatRoom, setSeatRoom] = useState(null);
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState('');
  const fields = initial => <>
    <label>Cơ sở<select name="cinemaId" defaultValue={initial.cinemaId ?? ''} required>
      <option value="" disabled>Chọn cơ sở</option><OptionList rows={options.cinemas} />
    </select></label>
    <label>Mã phòng<input name="code" defaultValue={initial.code} maxLength={30} required /></label>
    <label>Tên phòng<input name="name" defaultValue={initial.name} maxLength={120} required /></label>
  </>;
  return <>
    <div className={styles.split}>
      <Editor key={(editing.id ?? 'new') + ':' + version} title={editing.id ? 'Sửa phòng' : 'Thêm phòng'} initial={editing}
        path="/staff/rooms" fields={fields} onCancel={() => setEditing({})} onSaved={() => {
          setEditing({}); setVersion(value => value + 1); setMessage('Đã lưu phòng.'); rooms.reload();
        }} />
      <div className={styles.panel}>
        <h2>Danh sách phòng</h2>
        <RequestStatus loading={rooms.loading} error={rooms.error} />
        {message && <p className={styles.success} role="status">{message}</p>}
        {rooms.data && <DataTable columns={['Phòng', 'Cơ sở', 'Sức chứa', 'Thao tác']} rows={rooms.data} renderRow={room => <>
          <td><strong>{room.name}</strong><br />{room.code}</td>
          <td>{room.cinemaName}</td><td>{room.capacity} ghế</td>
          <td><div className={styles.actions}>
            <button type="button" className={styles.secondary} onClick={() => setEditing(room)}>Sửa</button>
            <button type="button" className={styles.secondary} onClick={() => setSeatRoom(room)}>Sơ đồ ghế</button>
          </div></td>
        </>} />}
      </div>
    </div>
    {seatRoom && <SeatsEditor key={seatRoom.id} roomId={seatRoom.id} onSaved={rooms.reload} />}
  </>;
}

function Showtimes() {
  const movies = useStaffData('/staff/movies');
  const rooms = useStaffData('/staff/rooms');
  const [query, setQuery] = useState({ scope: 'future', movieId: '', roomId: '' });
  const showtimes = useStaffData('/staff/showtimes?' + new URLSearchParams(query));
  const [editing, setEditing] = useState({});
  const [version, setVersion] = useState(0);
  const [created, setCreated] = useState(null);
  const movieRows = movies.data ?? empty;
  const roomRows = rooms.data ?? empty;
  const fields = initial => <>
    <label>Phim<select name="movieId" defaultValue={initial.movieId ?? ''} required>
      <option value="" disabled>Chọn phim</option><OptionList rows={movieRows} format={movie => movie.title} />
    </select></label>
    <label>Phòng<select name="roomId" defaultValue={initial.roomId ?? ''} required>
      <option value="" disabled>Chọn phòng</option><OptionList rows={roomRows} format={room => room.cinemaName + ' · ' + room.name} />
    </select></label>
    <label>Giờ bắt đầu (giờ Việt Nam)
      <input name="startTime" type="datetime-local" defaultValue={initial.startTime ? vnInputTime(initial.startTime) : ''} required />
    </label>
    <div className={styles.grid}>
      <label>Ghế thường (₫)<input name="standardPrice" type="number" min={1} max={10000000} defaultValue={initial.standardPrice ?? 85000} required /></label>
      <label>Ghế VIP (₫)<input name="vipPrice" type="number" min={1} max={10000000} defaultValue={initial.vipPrice ?? 105000} required /></label>
    </div>
  </>;
  const change = event => setQuery(value => ({ ...value, [event.target.name]: event.target.value }));
  return (
    <div className={styles.split}>
      <div>
        <RequestStatus loading={movies.loading || rooms.loading} error={movies.error || rooms.error} />
        {movies.data && rooms.data && <Editor key={(editing.id ?? 'new') + ':' + version} title={editing.id ? 'Sửa suất chiếu' : 'Tạo suất chiếu'}
          initial={editing} path="/staff/showtimes" fields={fields} transform={body => ({
            ...body, standardPrice: Number(body.standardPrice), vipPrice: Number(body.vipPrice), startTime: fromVnInput(body.startTime),
          })} onCancel={() => setEditing({})} onSaved={show => {
            setEditing({}); setVersion(value => value + 1); setCreated(show); showtimes.reload();
          }} />}
      </div>
      <div className={styles.panel}>
        <h2>Danh sách suất chiếu</h2>
        <div className={styles.filter}>
          <label>Thời gian<select name="scope" value={query.scope} onChange={change}><option value="future">Sắp bắt đầu</option><option value="past">Đã bắt đầu</option></select></label>
          <label>Phim<select name="movieId" value={query.movieId} onChange={change}><option value="">Tất cả</option><OptionList rows={movieRows} format={movie => movie.title} /></select></label>
          <label>Phòng<select name="roomId" value={query.roomId} onChange={change}><option value="">Tất cả</option><OptionList rows={roomRows} format={room => room.cinemaName + ' · ' + room.code} /></select></label>
        </div>
        {created && <p className={styles.success} role="status">Đã lưu suất #{created.id} · {created.movieTitle} · {formatTime(created.startTime)} · {created.capacity} ghế.</p>}
        <RequestStatus loading={showtimes.loading} error={showtimes.error} />
        {showtimes.data && <DataTable columns={['Suất chiếu', 'Khung giờ', 'Giá thường / VIP', 'Thao tác']} rows={showtimes.data} renderRow={show => <>
          <td><strong>{show.movieTitle}</strong><br />{show.cinemaName} · {show.roomCode}<br />ID {show.id} · {show.capacity} ghế</td>
          <td>{formatTime(show.startTime)}<br />{formatTime(show.endTime)}</td>
          <td>{formatMoney(show.standardPrice)}<br />{formatMoney(show.vipPrice)}</td>
          <td>{query.scope === 'future' && <button type="button" className={styles.secondary} onClick={() => setEditing(show)}>Sửa</button>}</td>
        </>} />}
      </div>
    </div>
  );
}

function CinemaWorkspace() {
  const options = useStaffData('/staff/cinema/options');
  const [selected, setSelected] = useState('movies');
  return <>
    <nav className={styles.actions} aria-label="Danh mục quản trị">
      {tabs.map(([key, label]) => <button type="button" key={key} aria-pressed={selected === key}
        className={selected === key ? styles.primary : styles.secondary} onClick={() => setSelected(key)}>{label}</button>)}
    </nav>
    <br />
    <RequestStatus loading={options.loading} error={options.error} />
    {options.data && selected === 'movies' && <Movies options={options.data} />}
    {options.data && selected === 'rooms' && <Rooms options={options.data} />}
    {options.data && selected === 'showtimes' && <Showtimes />}
  </>;
}

export default function CinemaPage() {
  return (
    <StaffArea title="Quản lý rạp" description="Quản lý phim, phòng, sơ đồ ghế và suất chiếu từ MySQL.">
      <CinemaWorkspace />
    </StaffArea>
  );
}
