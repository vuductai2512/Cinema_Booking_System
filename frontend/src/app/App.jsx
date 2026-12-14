import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import authRoutes from '../modules/auth/routes.jsx';
import discoveryRoutes from '../modules/discovery/routes.jsx';
import cinemaRoutes from '../modules/cinema/routes.jsx';
import bookingRoutes from '../modules/booking/routes.jsx';
import paymentTicketRoutes from '../modules/payment-ticket/routes.jsx';
import reportsRoutes from '../modules/reports/routes.jsx';

const moduleRoutes = [
  ...authRoutes,
  ...discoveryRoutes,
  ...cinemaRoutes,
  ...bookingRoutes,
  ...paymentTicketRoutes,
  ...reportsRoutes,
];
function ModuleLayout({ children }) {
  const isStaff = useLocation().pathname.startsWith('/staff/');
  return (
    <>
      <header>
        <Link to="/">TaCine</Link>
        <span>{isStaff ? 'Không gian nhân viên' : 'TaCine'}</span>
      </header>
      <main>{children}</main>
    </>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {moduleRoutes.map(({ path, element }) => (
          <Route
            key={path}
            path={path}
            element={
              path === '/' || path === '/movies' ? element : <ModuleLayout>{element}</ModuleLayout>
            }
          />
        ))}
        <Route
          path="*"
          element={
            <ModuleLayout>
              <h1>Không tìm thấy trang</h1>
              <Link to="/">Về trang chủ</Link>
            </ModuleLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
