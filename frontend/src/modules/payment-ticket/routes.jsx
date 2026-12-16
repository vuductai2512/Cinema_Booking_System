import StaffArea from '../../shared/staff/StaffArea.jsx';
import { Checkout, History, Ticket } from './pages/PaymentTicketPage.jsx';

export default [
  { path: '/payment/:code', element: <Checkout /> },
  { path: '/ticket/:code', element: <Ticket /> },
  {
    path: '/staff/check-in',
    element: (
      <StaffArea
        title="Tra cứu & Soát vé"
        description="Tra cứu đơn đặt vé trên toàn chuỗi và xác nhận soát vé tại rạp."
      >
        <History staff />
      </StaffArea>
    ),
  },
];
