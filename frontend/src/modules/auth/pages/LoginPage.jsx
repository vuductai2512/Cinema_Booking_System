import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { checkShowtimeAvailability } from '../api/authApi.js';
import { useAuth } from '../hooks/AuthContext.jsx';
import styles from './AuthPages.module.css';

function safeRedirectPath(raw) {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//')) {
    return null;
  }
  return raw;
}

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const redirectTarget = safeRedirectPath(
    searchParams.get('redirect') ?? location.state?.from ?? null,
  );
  const flashMessage = location.state?.message ?? null;

  const [email, setEmail] = useState(location.state?.email ?? '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const signedInUser = await login({ identifier: email.trim(), password });

      // Quy tắc M2.6.2: Sau khi đăng nhập để đặt ghế, kiểm tra lại suất chưa bắt đầu.
      if (redirectTarget && redirectTarget.startsWith('/booking')) {
        const queryPart = redirectTarget.split('?')[1] ?? '';
        const showtimeId = new URLSearchParams(queryPart).get('showtimeId');
        if (showtimeId) {
          try {
            const availability = await checkShowtimeAvailability(showtimeId);
            if (availability.started) {
              setError('Suất chiếu đã bắt đầu. Vui lòng chọn suất chiếu khác.');
              setSubmitting(false);
              return;
            }
            if (availability.soldOut) {
              setError('Suất chiếu này đã hết ghế. Vui lòng chọn suất chiếu khác.');
              setSubmitting(false);
              return;
            }
            navigate(redirectTarget, {
              replace: true,
              state: {
                showtime: availability,
                cinema: availability.cinema,
                room: availability.room,
              },
            });
            return;
          } catch (checkErr) {
            if (checkErr.status === 404) {
              setError('Suất chiếu không tồn tại hoặc đã bị gỡ.');
              setSubmitting(false);
              return;
            }
            // Nếu backend discovery tạm lỗi nhưng đăng nhập thành công, vẫn chuyển tiếp để M4 kiểm tra.
          }
        }
      }

      if (redirectTarget) {
        navigate(redirectTarget, { replace: true });
      } else if (signedInUser.role === 'STAFF') {
        navigate('/staff/cinema', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.authWrap}>
      <div className={styles.card}>
        <span className={styles.eyebrow}>TaCine · Tài khoản</span>
        <h1 className={styles.title}>Đăng nhập</h1>
        <p className={styles.subtitle}>
          Một tài khoản dùng chung tại tất cả các cơ sở trong hệ thống rạp TaCine.
        </p>

        {user && (
          <div className={styles.alertInfo}>
            Bạn đang đăng nhập với tài khoản <strong>{user.email}</strong> ({user.role}).
          </div>
        )}

        {flashMessage && <div className={styles.alertSuccess}>{flashMessage}</div>}
        {error && (
          <div role="alert" className={styles.alertError}>
            {error}
          </div>
        )}

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="login-email">Số điện thoại hoặc Email</label>
            <input
              id="login-email"
              type="text"
              required
              autoComplete="username"
              placeholder="0901234567 hoặc ban@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="login-password">Mật khẩu</label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className={styles.primaryBtn} disabled={submitting}>
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className={styles.footerLink}>
          Chưa có tài khoản?{' '}
          <Link to={redirectTarget ? `/register?redirect=${encodeURIComponent(redirectTarget)}` : '/register'}>
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </section>
  );
}
