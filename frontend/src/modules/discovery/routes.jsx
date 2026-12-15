import HomePage from './pages/HomePage.jsx';

export default [
  {
    path: '/',
    element: <HomePage />,
    label: 'M2 — Trang chủ TaCine (TV1)',
  },
  {
    path: '/movies',
    element: <HomePage />,
    label: 'M2 — Khám phá phim và lịch chiếu (TV1)',
  },
  {
    path: '/movies/:movieCode',
    element: <HomePage />,
    label: 'M2 — Chi tiết phim',
  },
];
