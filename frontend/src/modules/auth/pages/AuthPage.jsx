import { Link } from 'react-router-dom';
export default function AuthPage() {
  return (
    <section>
      <p>M1 · TV1</p>
      <h1>Tài khoản và phân quyền</h1>
      <p>Trang khởi tạo. Triển khai chức năng trong frontend/src/modules/auth.</p>
      <p>Chưa có nghiệp vụ, dữ liệu thật hoặc kiểm tra quyền.</p>
      <Link to="/">Về trang phân công</Link>
    </section>
  );
}
