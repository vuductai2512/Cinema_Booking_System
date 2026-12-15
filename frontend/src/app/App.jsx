import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import AuthModal from '../modules/auth/components/AuthModal.jsx';
import { AuthProvider } from '../modules/auth/hooks/AuthContext.jsx';
import authRoutes from '../modules/auth/routes.jsx';
import discoveryRoutes from '../modules/discovery/routes.jsx';
import cinemaRoutes from '../modules/cinema/routes.jsx';
import bookingRoutes from '../modules/booking/routes.jsx';
import paymentTicketRoutes from '../modules/payment-ticket/routes.jsx';
import reportsRoutes from '../modules/reports/routes.jsx';
import SiteHeader from '../shared/components/SiteHeader.jsx';
import { ToastProvider } from '../shared/components/ToastProvider.jsx';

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
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <SiteHeader>
            <Routes>
              {moduleRoutes.map(({ path, element }) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    discoveryRoutes.some((route) => route.path === path) ? (
                      element
                    ) : (
                      <main>{element}</main>
                    )
                  }
                />
              ))}
              <Route
                path="*"
                element={
                  <main>
                    <h1>Không tìm thấy trang</h1>
                    <Link to="/">Về trang chủ</Link>
                  </main>
                }
              />
            </Routes>
          </SiteHeader>
          <AuthModal />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
