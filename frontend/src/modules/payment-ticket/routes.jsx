import { Checkout, History, Ticket } from './pages/PaymentTicketPage.jsx';
export default [
  { path: '/payment/:code', element: <Checkout /> },
  { path: '/ticket/:code', element: <Ticket /> },
  { path: '/my-tickets', element: <History /> },
  { path: '/staff/check-in', element: <History staff /> },
];
