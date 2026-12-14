import { useState } from 'react';
import StaffArea, { RequestStatus, useStaffData } from '../../../shared/staff/StaffArea.jsx';
import styles from '../../../shared/staff/StaffArea.module.css';
import { formatMoney, formatNumber, formatTime, percent, vnInputTime } from '../../../shared/staff/format.js';
import reportStyles from './ReportsPage.module.css';

function Chart({ title, rows, metric, format, ceiling, secondary = false }) {
  const max = ceiling ?? Math.max(1, ...rows.map(row => row[metric]));
  return (
    <section className={styles.panel}>
      <h2>{title}</h2>
      {!rows.length ? <p className={styles.muted}>Chưa có suất trong khoảng đã chọn.</p> : (
        <div className={reportStyles.chart} role="list" aria-label={title}>
          {rows.map(row => <div className={reportStyles.chartRow} key={row.date} role="listitem">
            <span>{row.date.slice(8)}/{row.date.slice(5,7)}{rows.length > 31 ? '/' + row.date.slice(2,4) : ''}</span>
            <div className={reportStyles.track} aria-hidden="true">
              <div className={secondary ? reportStyles.fillSecondary : reportStyles.fill}
                style={{ width: Math.min(100, row[metric] * 100 / max) + '%' }} />
            </div>
            <strong>{format(row[metric])}</strong>
          </div>)}
        </div>
      )}
    </section>
  );
}

function csvValue(value) {
  const text = String(value);
  return '"' + (/^[\s\uFEFF]*[=+\-@]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
}
function downloadCsv(report) {
  const cells = [
    ['Phim', 'Cơ sở', 'Phòng', 'Giờ chiếu (VN)', 'Số vé', 'Sức chứa', 'Doanh thu VND', 'Lấp đầy %'],
    ...report.showtimes.map(show => [show.movieTitle, show.cinemaName, show.roomCode, formatTime(show.startTime),
      show.ticketsSold, show.capacity, show.revenue, show.occupancyRate]),
  ];
  const content = '\uFEFF' + cells.map(row => row.map(csvValue).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tacine-' + report.from + '-' + report.to + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ReportWorkspace() {
  const today = vnInputTime().slice(0,10);
  const [filters, setFilters] = useState({ from: today.slice(0,8) + '01', to: today, movieId: '', cinemaId: '' });
  const [submitted, setSubmitted] = useState(filters);
  const options = useStaffData('/staff/cinema/options');
  const movies = useStaffData('/staff/movies');
  const reportRequest = useStaffData('/staff/reports/summary?' + new URLSearchParams(submitted));
  const report = reportRequest.data;
  const changed = Object.keys(filters).some(key => filters[key] !== submitted[key]);
  const change = event => setFilters(value => ({ ...value, [event.target.name]: event.target.value }));
  return <>
    <form className={styles.filter} onSubmit={event => { event.preventDefault(); setSubmitted({ ...filters }); reportRequest.reload(); }}>
      <label>Từ ngày<input type="date" name="from" value={filters.from} onChange={change} required /></label>
      <label>Đến ngày<input type="date" name="to" value={filters.to} onChange={change} required /></label>
      <label>Cơ sở<select name="cinemaId" value={filters.cinemaId} onChange={change}>
        <option value="">Tất cả cơ sở</option>
        {options.data?.cinemas.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select></label>
      <label>Phim<select name="movieId" value={filters.movieId} onChange={change}>
        <option value="">Tất cả phim</option>
        {movies.data?.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}
      </select></label>
      <button type="submit" className={styles.primary}>Xem thống kê</button>
      <button type="button" className={styles.secondary} disabled={changed || !report?.showtimes.length} onClick={() => downloadCsv(report)}>Xuất CSV</button>
    </form>
    {changed && <p className={styles.muted} role="status">Bộ lọc đã thay đổi. Bấm “Xem thống kê” để cập nhật bảng, biểu đồ và CSV.</p>}
    <RequestStatus loading={reportRequest.loading} error={reportRequest.error || options.error || movies.error} />
    {report && <>
      <div className={reportStyles.metrics}>
        {[['Tổng số suất', formatNumber(report.summary.showtimeCount)],
          ['Vé đã bán', formatNumber(report.summary.ticketsSold)],
          ['Doanh thu vé', formatMoney(report.summary.revenue)],
          ['Tỷ lệ lấp đầy', percent(report.summary.occupancyRate)]].map(([label, value]) =>
          <div className={styles.panel} key={label}><span>{label}</span><strong>{value}</strong></div>,
        )}
      </div>
      <div className={reportStyles.charts}>
        <Chart title="Doanh thu vé theo ngày chiếu" rows={report.days} metric="revenue" format={formatMoney} />
        <Chart title="Tỷ lệ lấp đầy theo ngày chiếu" rows={report.days} metric="occupancyRate" format={percent} ceiling={100} secondary />
      </div>
      <section className={styles.panel}>
        <h2>Chi tiết từng suất</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr>{['Suất chiếu', 'Phim', 'Rạp / phòng', 'Số vé / sức chứa', 'Doanh thu', 'Lấp đầy'].map(header =>
              <th key={header} scope="col">{header}</th>)}</tr></thead>
            <tbody>{report.showtimes.map(show => <tr key={show.id}>
              <td>{formatTime(show.startTime)}</td><td>{show.movieTitle}</td>
              <td>{show.cinemaName} · {show.roomCode}</td><td>{show.ticketsSold} / {show.capacity}</td>
              <td>{formatMoney(show.revenue)}</td><td>{percent(show.occupancyRate)}</td>
            </tr>)}</tbody>
          </table>
        </div>
        {!report.showtimes.length && <p className={styles.muted}>Chưa có suất chiếu khớp bộ lọc.</p>}
      </section>
    </>}
  </>;
}

export default function ReportsPage() {
  return <StaffArea title="Thống kê rạp" description="Lọc theo ngày chiếu, phim và cơ sở. Doanh thu lấy từ vé đã xác nhận.">
    <ReportWorkspace />
  </StaffArea>;
}
