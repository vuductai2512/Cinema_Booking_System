import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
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
export default function App() {
  return (
    <BrowserRouter>
      <header>
        <Link to="/">Cinema Booking</Link>
        <span>Bộ khung làm việc nhóm</span>
      </header>
      <main>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <h1>Phân chia 6 module cho 3 thành viên</h1>
                <p>Các trang dưới đây là placeholder, chưa có nghiệp vụ hoặc bảo vệ quyền.</p>
                <div className="module-grid">
                  {moduleRoutes.map((route) => (
                    <Link className="module-card" key={route.path} to={route.path}>
                      {route.label}
                    </Link>
                  ))}
                </div>
              </>
            }
          />
          {moduleRoutes.map(({ path, element }) => (
            <Route key={path} path={path} element={element} />
          ))}
          <Route path="*" element={<h1>Không tìm thấy trang</h1>} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
