import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../../../shared/components/ToastProvider.jsx';
import { useAuth } from '../hooks/AuthContext.jsx';
import styles from './UserMenu.module.css';

function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function UserMenu() {
  const { user, isStaff, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  if (!user) return null;

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    toast.info('Đã đăng xuất khỏi tài khoản.');
    navigate('/', { replace: true });
  };

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={styles.avatar} aria-hidden="true">
          {initialsOf(user.fullName)}
        </span>
        <span className={styles.name}>{user.fullName}</span>
        <span className={`${styles.caret} ${open ? styles.caretOpen : ''}`} aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <div className={styles.dropdown} role="menu">
          <div className={styles.userHeader}>
            <strong>{user.fullName}</strong>
            <small>{user.email || user.phone}</small>
            <span className={styles.badge}>
              {isStaff ? 'Nhân viên (STAFF)' : 'Thành viên TaCine'}
            </span>
          </div>

          <Link to="/profile" className={styles.item} role="menuitem" onClick={() => setOpen(false)}>
            Hồ sơ cá nhân
          </Link>
          <Link to="/my-tickets" className={styles.item} role="menuitem" onClick={() => setOpen(false)}>
            Vé của tôi
          </Link>

          {isStaff && (
            <>
              <div className={styles.divider} />
              <Link
                to="/staff/cinema"
                className={styles.item}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                Quản lý rạp
              </Link>
              <Link
                to="/staff/reports"
                className={styles.item}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                Thống kê doanh thu
              </Link>
              <Link
                to="/staff/check-in"
                className={styles.item}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                Tra cứu & Soát vé
              </Link>
            </>
          )}

          <div className={styles.divider} />
          <button
            type="button"
            role="menuitem"
            className={`${styles.item} ${styles.logout}`}
            onClick={handleLogout}
          >
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
