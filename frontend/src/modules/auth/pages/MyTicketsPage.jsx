import { cinemaAddress } from '../../../shared/cinemaDisplay.js';
import SeatExchange from '../../payment-ticket/components/SeatExchange.jsx';
import Receipt from '../../payment-ticket/Receipt.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiRequest } from '../../../shared/api/client.js';
import { fetchMyBookings, fetchMyTicketDetail } from '../api/authApi.js';
import { useAuth } from '../hooks/AuthContext.jsx';
import styles from './AuthPages.module.css';

const STATUS_LABELS = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  CONFIRMED: 'Đã thanh toán',
  EXPIRED: 'Hết hạn',
  CANCELLED: 'Đã hủy',
};

const formatMoney = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(value ?? 0));

const formatVietnamDateTime = (iso) => {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return String(iso);
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(parsed);
};

export default function MyTicketsPage() {
  const { user, loading: authLoading } = useAuth();
  const [cinemas, setCinemas] = useState([]);
  const [cinemaId, setCinemaId] = useState('');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [apiPending, setApiPending] = useState(false);

  const dialogRef = useRef(null);
  const requestId = useRef(0);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [ticketError, setTicketError] = useState('');

  useEffect(() => {
    apiRequest('/cinemas')
      .then(({ data }) => setCinemas(data ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setApiPending(false);

    fetchMyBookings({ cinemaId: cinemaId || undefined })
      .then((items) => {
        if (!cancelled) setBookings(items);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 404) {
          setApiPending(true);
          setBookings([]);
        } else {
          setError(err.message || 'Không tải được lịch sử đặt vé.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, cinemaId]);

  if (authLoading) {
    return (
      <section className={styles.wideWrap}>
        <p role="status">Đang kiểm tra phiên đăng nhập...</p>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login?redirect=/my-tickets" replace />;
  }

  const handleOpenTicket = async (ticketCode) => {
    if (!ticketCode) return;
    const id = ++requestId.current;
    setSelectedTicket(null);
    dialogRef.current.showModal();
    dialogRef.current.scrollTop = 0;
    setTicketLoading(true);
    setTicketError('');
    try {
      const detail = await fetchMyTicketDetail(ticketCode);
      if (id === requestId.current) setSelectedTicket(detail);
    } catch (err) {
      if (id === requestId.current) setTicketError(err.message || 'Không tải được chi tiết vé.');
    } finally {
      if (id === requestId.current) setTicketLoading(false);
    }
  };

  return (
    <section className={styles.wideWrap}>
      <div className={styles.toolbar}>
        <div>
          <span className={styles.eyebrow}>Tài khoản · {user.email}</span>
          <h1 className={styles.title}>Vé của tôi</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
            <span>Cơ sở:</span>
            <select
              value={cinemaId}
              onChange={(e) => {
                setCinemaId(e.target.value);
                setSelectedTicket(null);
              }}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e6',
                background: '#fff',
              }}
            >
              <option value="">Tất cả cơ sở</option>
              {cinemas.map((cinema) => (
                <option key={cinema.id} value={cinema.id}>
                  {cinema.name}
                </option>
              ))}
            </select>
          </label>
          <Link to="/movies" className={styles.secondaryBtn}>
            Đặt vé mới
          </Link>
        </div>
      </div>

      {apiPending && (
        <div className={styles.alertInfo}>
Chưa thể tải lịch sử đặt vé. Vui lòng thử lại sau.
        </div>
      )}

      {error && (
        <div role="alert" className={styles.alertError}>
          {error}
        </div>
      )}

      {loading && <p role="status">Đang tải danh sách đơn và vé...</p>}

      {!loading && !apiPending && !error && bookings.length === 0 && (
        <div className={styles.card}>
          <p style={{ margin: 0, color: '#52627d' }}>
            Bạn chưa có đơn đặt vé nào{cinemaId ? ' tại cơ sở đã chọn' : ''}.
          </p>
        </div>
      )}

      <div className={styles.bookingList}>
        {bookings.map((booking) => {
          const code = booking.bookingCode ?? booking.booking_code ?? booking.id;
          const ticketCode = booking.ticketCode ?? booking.ticket?.ticketCode ?? null;
          const status = booking.status;
          const expiresAt = booking.expiresAt ?? booking.expires_at;
          const canContinuePayment =
            status === 'PENDING_PAYMENT' && (!expiresAt || Date.parse(expiresAt) > Date.now());
          const seatsText = Array.isArray(booking.seats)
            ? booking.seats.map((s) => s.seatCode ?? s.seat_code_snapshot ?? s).join(', ')
            : booking.seatCodes?.join(', ') ?? '—';

          return (
            <article key={code} className={styles.bookingCard}>
              <div className={styles.bookingInfo}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <span className={`${styles.statusBadge} ${styles[`status${status}`] ?? ''}`}>
                    {STATUS_LABELS[status] ?? status}
                  </span>
                  <strong style={{ fontSize: '0.88rem', color: '#52627d' }}>Mã đơn: {code}</strong>
                </div>
                <h3>{booking.movieTitle ?? booking.movie?.title ?? 'Suất chiếu TaCine'}</h3>
                <p className={styles.bookingMeta}>
                  {booking.cinemaName ?? booking.cinema?.name ?? 'Cơ sở TaCine'} · Phòng{' '}
                  {booking.roomCode ?? booking.room?.code ?? '—'} ·{' '}
                  {formatVietnamDateTime(booking.startTime ?? booking.showtime?.startTime)}
                </p>
                <p className={styles.bookingMeta}>
                  Ghế: <strong>{seatsText}</strong> · Tổng tiền:{' '}
                  <strong>{formatMoney(booking.totalAmount ?? booking.total_amount)}</strong>
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {canContinuePayment && (
                  <Link to={`/payment/${encodeURIComponent(code)}`} className={styles.primaryBtn}>
                    Tiếp tục thanh toán
                  </Link>
                )}
                {status === 'CONFIRMED' && ticketCode && (
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    aria-haspopup="dialog"
                    onClick={() => handleOpenTicket(ticketCode)}
                  >
                    Xem chi tiết vé
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => {
          requestId.current++;
          setSelectedTicket(null);
        }}
        aria-labelledby="ticket-title"
        className={styles.ticketDialog}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div>
          <div className={styles.ticketHeader}>
            <h2 id="ticket-title">Chi tiết vé điện tử</h2>
            <button type="button" className={styles.secondaryBtn} onClick={() => dialogRef.current.close()}>
              Đóng
            </button>
          </div>
          <div className={styles.ticketBody}>
            {ticketLoading && <p role="status">Đang tải chi tiết vé...</p>}
            {ticketError && <div role="alert" className={styles.alertError}>{ticketError}</div>}
            {selectedTicket && (
              <>
                <dl className={styles.detailGrid}>
                  <div>
                    <dt>Phim</dt>
                    <dd>{selectedTicket.movieTitle ?? selectedTicket.movie?.title ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Cơ sở & Phòng</dt>
                    <dd>
                      {selectedTicket.cinemaName ?? selectedTicket.cinema_name_snapshot ?? '—'} · Phòng{' '}
                      {selectedTicket.roomCode ?? selectedTicket.room_code_snapshot ?? '—'}
                    </dd>
                  </div>
                  <div>
                    <dt>Địa chỉ rạp</dt>
                    <dd>{cinemaAddress(selectedTicket.cinemaAddress ?? selectedTicket.cinema_address_snapshot) ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Giờ chiếu</dt>
                    <dd>{formatVietnamDateTime(selectedTicket.startTime ?? selectedTicket.showtime?.startTime)}</dd>
                  </div>
                  <div>
                    <dt>Danh sách ghế</dt>
                    <dd>
                      {Array.isArray(selectedTicket.seats)
                        ? selectedTicket.seats.map((s) => s.seatCode ?? s.seat_code_snapshot ?? s).join(', ')
                        : selectedTicket.seatCodes?.join(', ') ?? '—'}
                    </dd>
                  </div>
                  <div>
                    <dt>Tổng tiền</dt>
                    <dd>{formatMoney(selectedTicket.totalAmount ?? selectedTicket.total_amount)}</dd>
                  </div>
                  <div>
                    <dt>Thanh toán lúc</dt>
                    <dd>{formatVietnamDateTime(selectedTicket.issuedAt ?? selectedTicket.issued_at)}</dd>
                  </div>
                  <div>
                    <dt>Trạng thái soát vé</dt>
                    <dd>
                      {selectedTicket.checkedInAt || selectedTicket.checked_in_at
                        ? `Đã soát lúc ${formatVietnamDateTime(selectedTicket.checkedInAt ?? selectedTicket.checked_in_at)}`
                        : 'Chưa soát vé'}
                    </dd>
                  </div>
                </dl>
                <SeatExchange
                  ticket={selectedTicket}
                  onChanged={(seats) => {
                    const code = selectedTicket.bookingCode;
                    setSelectedTicket(current => current?.bookingCode === code ? { ...current, seats } : current);
                    setBookings(items => items.map(item => item.bookingCode === code
                      ? { ...item, seats, seatCodes: seats.map(s => s.seatCode) }
                      : item));
                  }}
                />
                <Receipt ticket={selectedTicket} />
              </>
            )}
          </div>
        </div>
      </dialog>
    </section>
  );
}
