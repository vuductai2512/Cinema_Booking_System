import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import styles from './StaffArea.module.css';

export function useStaffData(path) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ path: null, version: -1, data: null, error: '' });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    apiRequest(path, { signal: controller.signal }).then(
      value => { if (!controller.signal.aborted) setResult({ path, version, data: value.data, error: '' }); },
      error => { if (!controller.signal.aborted) setResult({ path, version, data: null, error: error.message }); },
    );
    return () => controller.abort();
  }, [path, version]);
  const current = result.path === path && result.version === version;
  return {
    data: current ? result.data : null,
    error: current ? result.error : '',
    loading: Boolean(path && !current),
    reload: () => setVersion(value => value + 1),
  };
}

export function staffWrite(path, method, body) {
  return apiRequest(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
}

export function RequestStatus({ loading, error }) {
  if (error) return <p className={styles.error} role="alert">{error}</p>;
  if (loading) return <p className={styles.muted} role="status">Đang tải dữ liệu…</p>;
  return null;
}

function StaffSignIn({ demoEnabled, onSignIn, blocked }) {
  const [state, setState] = useState({ busy: false, error: '' });
  async function submit(event) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
    setState({ busy: true, error: '' });
    try {
      const result = await staffWrite('/staff/session', 'POST', { email, password });
      onSignIn(result.data);
    } catch (error) {
      setState({ busy: false, error: error.message });
    }
  }
  return (
    <div className={styles.signIn}>
      <h1>Đăng nhập nhân viên</h1>
      <p>{blocked ? 'Tài khoản hiện tại không có quyền nhân viên.' : 'Đăng nhập để quản lý rạp và xem báo cáo.'}</p>
      {demoEnabled && !blocked ? (
        <form onSubmit={submit} className={styles.form}>
          <label>Email nhân viên<input name="email" type="email" autoComplete="username" required /></label>
          <label>Mật khẩu<input name="password" type="password" autoComplete="current-password" required /></label>
          <RequestStatus error={state.error} />
          <button type="submit" className={styles.primary} disabled={state.busy}>Đăng nhập</button>
        </form>
      ) : <Link to="/login">Mở trang đăng nhập TaCine</Link>}
    </div>
  );
}

export default function StaffArea({ title, description, children }) {
  const session = useStaffData('/staff/session');
  const [override, setOverride] = useState(null);
  const [logoutError, setLogoutError] = useState('');
  const { pathname } = useLocation();
  const state = override ?? session.data;
  if (!state) return <RequestStatus loading={session.loading} error={session.error} />;
  if (state.user?.role !== 'STAFF') {
    return <StaffSignIn onSignIn={setOverride} demoEnabled={state.demoEnabled} blocked={Boolean(state.user)} />;
  }
  async function logout() {
    try {
      const response = await staffWrite('/staff/session', 'DELETE');
      setOverride(response.data);
    } catch (error) {
      setLogoutError(error.message);
    }
  }
  return (
    <section className={styles.area}>
      <nav className={styles.navigation} aria-label="Menu nhân viên">
        <Link to="/staff/cinema" aria-current={pathname === '/staff/cinema' ? 'page' : undefined}>Quản lý rạp</Link>
        <Link to="/staff/reports" aria-current={pathname === '/staff/reports' ? 'page' : undefined}>Thống kê doanh thu</Link>
        <Link to="/staff/check-in" aria-current={pathname === '/staff/check-in' ? 'page' : undefined}>Tra cứu & Soát vé</Link>
        {state.demoSession && <button type="button" className={styles.plain} onClick={logout}>Đăng xuất</button>}
      </nav>
      <div className={styles.heading}>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <RequestStatus error={logoutError} />
      {children}
    </section>
  );
}
