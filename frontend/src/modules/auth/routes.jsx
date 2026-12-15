import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import MyTicketsPage from './pages/MyTicketsPage.jsx';

export default [
  { path: '/login', element: <LoginPage />, label: 'M1 — Đăng nhập (TV1)' },
  { path: '/register', element: <RegisterPage />, label: 'M1 — Đăng ký tài khoản (TV1)' },
  { path: '/profile', element: <ProfilePage />, label: 'M1 — Hồ sơ cá nhân (TV1)' },
  { path: '/my-tickets', element: <MyTicketsPage />, label: 'M1 — Vé của tôi (TV1)' },
];
