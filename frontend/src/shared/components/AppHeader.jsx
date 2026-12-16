import { Link, useLocation } from 'react-router-dom';
import UserMenu from '../../modules/auth/components/UserMenu.jsx';
import { useAuth } from '../../modules/auth/hooks/AuthContext.jsx';
import styles from './AppHeader.module.css';

export default function AppHeader() {
  const { user, isStaff, openAuthModal } = useAuth();
  const { pathname } = useLocation();

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <Link to="/" className={styles.brand}>
          TaCine
        </Link>
        <nav className={styles.nav} aria-label="Điều hướng dùng chung">
          <Link to="/" className={pathname === '/' ? styles.active : undefined}>
            Trang chủ
          </Link>
          <Link to="/movies" className={pathname === '/movies' ? styles.active : undefined}>
            Phim & Lịch chiếu
          </Link>
          {isStaff && (
            <>
              <Link
                to="/staff/cinema"
                className={pathname.startsWith('/staff/cinema') ? styles.active : undefined}
              >
                Quản lý rạp
              </Link>
              <Link
                to="/staff/reports"
                className={pathname.startsWith('/staff/reports') ? styles.active : undefined}
              >
                Thống kê doanh thu
              </Link>
              <Link
                to="/staff/check-in"
                className={pathname.startsWith('/staff/check-in') ? styles.active : undefined}
              >
                Soát vé
              </Link>
            </>
          )}
        </nav>
      </div>

      <div className={styles.right}>
        {user ? (
          <UserMenu />
        ) : (
          <>
            <button
              type="button"
              className={styles.linkBtn}
              style={{ border: 0, background: 'transparent', cursor: 'pointer' }}
              onClick={() => openAuthModal('login')}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              className={styles.primaryLink}
              style={{ border: 0, cursor: 'pointer' }}
              onClick={() => openAuthModal('register')}
            >
              Đăng ký ngay
            </button>
          </>
        )}
      </div>
    </header>
  );
}
