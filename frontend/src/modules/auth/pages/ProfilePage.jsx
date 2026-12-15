import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useToast } from '../../../shared/components/ToastProvider.jsx';
import {
  requestMyEmailOtp,
  requestMyPhoneOtp,
  verifyMyEmailOtp,
  verifyMyPhoneOtp,
} from '../api/authApi.js';
import PasswordInput from '../components/PasswordInput.jsx';
import { useAuth } from '../hooks/AuthContext.jsx';
import styles from './AuthPages.module.css';

function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfilePage() {
  const { user, loading, updateProfile, changePassword, refreshSession, openAuthModal } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Card 1: Thông tin cá nhân
  const [fullName, setFullName] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  // Modal thay đổi SĐT bằng OTP
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [phoneDemoOtp, setPhoneDemoOtp] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneCountdown, setPhoneCountdown] = useState(0);
  const [phoneSending, setPhoneSending] = useState(false);
  const [phoneSaving, setPhoneSaving] = useState(false);
  const [phoneError, setPhoneError] = useState('');

  // Card 2: Liên kết & Cập nhật Email bằng OTP
  const [newEmail, setNewEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [emailDemoOtp, setEmailDemoOtp] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailCountdown, setEmailCountdown] = useState(0);
  const [emailSending, setEmailSending] = useState(false);
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailSuccess, setEmailSuccess] = useState('');

  // Card 3: Đổi mật khẩu
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    if (user) {
      setFullName(user.fullName ?? '');
    }
  }, [user]);

  useEffect(() => {
    if (emailCountdown <= 0) return undefined;
    const t = window.setTimeout(() => setEmailCountdown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(t);
  }, [emailCountdown]);

  useEffect(() => {
    if (phoneCountdown <= 0) return undefined;
    const t = window.setTimeout(() => setPhoneCountdown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(t);
  }, [phoneCountdown]);

  if (loading) {
    return (
      <section className={styles.wideWrap}>
        <p role="status">Đang tải thông tin tài khoản...</p>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login?redirect=/profile" replace />;
  }

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setProfileSaving(true);
    try {
      await updateProfile({ fullName: fullName.trim() });
      setProfileSuccess('Cập nhật thông tin cá nhân thành công.');
      toast.success('Đã lưu thông tin cá nhân.');
    } catch (err) {
      setProfileError(err.message || 'Không thể cập nhật hồ sơ.');
    } finally {
      setProfileSaving(false);
    }
  };

  const openPhoneModal = () => {
    setNewPhone('');
    setPhoneOtp('');
    setPhoneDemoOtp('');
    setPhoneOtpSent(false);
    setPhoneError('');
    setPhoneModalOpen(true);
  };

  const handleRequestPhoneOtp = async () => {
    setPhoneError('');
    setPhoneSending(true);
    try {
      const result = await requestMyPhoneOtp({ phone: newPhone.trim() });
      setNewPhone(result.phone);
      setPhoneOtpSent(true);
      setPhoneDemoOtp(result.demoOtp ?? '');
      if (result.demoOtp) setPhoneOtp(result.demoOtp);
      setPhoneCountdown(60);
      toast.info(`Đã gửi mã OTP tới số ${result.phone}`);
    } catch (err) {
      setPhoneError(err.message || 'Không thể gửi mã OTP.');
    } finally {
      setPhoneSending(false);
    }
  };

  const handleVerifyPhoneOtp = async (event) => {
    event.preventDefault();
    setPhoneError('');
    setPhoneSaving(true);
    try {
      await verifyMyPhoneOtp({ phone: newPhone.trim(), otp: phoneOtp.trim() });
      await refreshSession();
      setPhoneModalOpen(false);
      toast.success('Cập nhật số điện thoại thành công!');
    } catch (err) {
      setPhoneError(err.message || 'Xác thực OTP thất bại.');
    } finally {
      setPhoneSaving(false);
    }
  };

  const handleRequestEmailOtp = async () => {
    setEmailError('');
    setEmailSuccess('');
    setEmailSending(true);
    try {
      const result = await requestMyEmailOtp({ email: newEmail.trim() });
      setNewEmail(result.email);
      setEmailOtpSent(true);
      setEmailDemoOtp(result.demoOtp ?? '');
      if (result.demoOtp) setEmailOtp(result.demoOtp);
      setEmailCountdown(60);
      toast.info(`Đã gửi mã OTP tới ${result.email}`);
    } catch (err) {
      setEmailError(err.message || 'Không thể gửi mã OTP email.');
    } finally {
      setEmailSending(false);
    }
  };

  const handleVerifyEmailOtp = async (event) => {
    event.preventDefault();
    setEmailError('');
    setEmailSuccess('');
    setEmailSaving(true);
    try {
      await verifyMyEmailOtp({ email: newEmail.trim(), otp: emailOtp.trim() });
      await refreshSession();
      setNewEmail('');
      setEmailOtp('');
      setEmailDemoOtp('');
      setEmailOtpSent(false);
      setEmailSuccess('Liên kết & cập nhật Email thành công!');
      toast.success('Đã cập nhật Email liên kết!');
    } catch (err) {
      setEmailError(err.message || 'Xác thực OTP Email thất bại.');
    } finally {
      setEmailSaving(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPwdError('');

    if (newPassword.length < 8) {
      setPwdError('Mật khẩu mới phải có tối thiểu 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setPwdSaving(true);
    try {
      const result = await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      toast.info('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.');
      navigate('/', { replace: true });
      openAuthModal('login', {
        email: user.phone || user.email,
        message:
          result?.message ||
          'Đổi mật khẩu thành công. Toàn bộ phiên cũ đã được thu hồi, vui lòng đăng nhập lại.',
      });
    } catch (err) {
      setPwdError(err.message || 'Đổi mật khẩu thất bại.');
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <section className={styles.wideWrap}>
      <div style={{ marginBottom: '22px' }}>
        <h1 className={styles.title} style={{ marginBottom: '4px' }}>
          Hồ sơ tài khoản
        </h1>
        <p className={styles.subtitle} style={{ marginBottom: 0 }}>
          Quản lý thông tin cá nhân và cài đặt bảo mật
        </p>
      </div>

      <div className={styles.profileLayout}>
        {/* Cột trái: giữ nguyên thẻ sidebar TaCine */}
        <aside className={styles.card} style={{ textAlign: 'center' }}>
          <div
            style={{
              width: '84px',
              height: '84px',
              margin: '0 auto 14px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #2550ae, #4c7ef3)',
              color: '#ffffff',
              display: 'grid',
              placeItems: 'center',
              fontSize: '1.8rem',
              fontWeight: 800,
              boxShadow: '0 10px 24px rgba(37, 80, 174, 0.25)',
            }}
          >
            {initialsOf(user.fullName)}
          </div>
          <h2 className={styles.title} style={{ fontSize: '1.28rem', marginBottom: '4px' }}>
            {user.fullName}
          </h2>
          <p style={{ margin: '0 0 10px', color: '#52627d', fontSize: '0.88rem', wordBreak: 'break-all' }}>
            {user.email || user.phone}
          </p>
          <span className={styles.roleBadge}>
            {user.role === 'STAFF' ? 'Nhân viên (STAFF)' : 'Thành viên (CUSTOMER)'}
          </span>

          <div
            style={{
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: '1px solid #eef2f8',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <Link to="/my-tickets" className={styles.secondaryBtn}>
              Vé của tôi
            </Link>
            <Link to="/movies" className={styles.secondaryBtn}>
              Khám phá phim & Đặt vé
            </Link>
            {user.role === 'STAFF' && (
              <Link to="/staff/cinema" className={styles.secondaryBtn}>
                Không gian quản trị rạp
              </Link>
            )}
          </div>

          <p style={{ margin: '18px 0 0', fontSize: '0.78rem', color: '#64748b', lineHeight: 1.5 }}>
            Phiên đăng nhập được bảo vệ bằng cookie HttpOnly và mã chống CSRF.
          </p>
        </aside>

        {/* Cột phải: 3 Card theo đúng phong cách TaVivu */}
        <div>
          {/* Card 1: Thông tin cá nhân + Đổi SĐT bằng OTP */}
          <div className={styles.card}>
            <h3 className={styles.title} style={{ fontSize: '1.22rem', marginBottom: '16px' }}>
              Thông tin cá nhân
            </h3>

            {profileError && (
              <div role="alert" className={styles.alertError}>
                {profileError}
              </div>
            )}
            {profileSuccess && <div className={styles.alertSuccess}>{profileSuccess}</div>}

            <form className={styles.form} onSubmit={handleProfileSubmit}>
              <div className={styles.field}>
                <label htmlFor="prof-name">
                  Họ và tên <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="prof-phone">Số điện thoại</label>
                <div className={styles.phoneActionRow}>
                  <input
                    id="prof-phone"
                    type="tel"
                    readOnly
                    value={user.phone || 'Chưa thiết lập'}
                  />
                  <button
                    type="button"
                    className={styles.changePhoneBtn}
                    onClick={openPhoneModal}
                  >
                    Thay đổi số điện thoại
                  </button>
                </div>
              </div>

              <div>
                <button type="submit" className={styles.primaryBtn} disabled={profileSaving}>
                  {profileSaving ? 'Đang lưu...' : 'Lưu thông tin'}
                </button>
              </div>
            </form>
          </div>

          {/* Card 2: Liên kết & Cập nhật Email bằng OTP (giống TaVivu) */}
          <div className={styles.card}>
            <div className={styles.cardTitleRow}>
              <h3 className={styles.title} style={{ fontSize: '1.22rem', marginBottom: 0 }}>
                Liên kết & Cập nhật Email
              </h3>
              {user.email ? (
                <span className={styles.badgeVerified}>✓ Đã liên kết</span>
              ) : (
                <span className={styles.badgeUnverified}>Chưa liên kết</span>
              )}
            </div>
            <p className={styles.subtitle}>
              {user.email
                ? `Email liên kết hiện tại của bạn: ${user.email}`
                : 'Bạn có thể cập nhật thêm Email tại đây bất cứ lúc nào để nhận vé xem phim điện tử.'}
            </p>

            {emailError && (
              <div role="alert" className={styles.alertError}>
                {emailError}
              </div>
            )}
            {emailSuccess && <div className={styles.alertSuccess}>{emailSuccess}</div>}

            <form className={styles.form} onSubmit={handleVerifyEmailOtp}>
              <div className={styles.field}>
                <label htmlFor="prof-new-email">
                  {user.email ? 'Đổi sang Email mới' : 'Nhập địa chỉ Email'}{' '}
                  <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  id="prof-new-email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <div className={styles.otpLabelRow}>
                  <label htmlFor="prof-email-otp">
                    Mã xác thực OTP <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  {emailOtpSent && <span className={styles.otpSentBadge}>Đã gửi mã</span>}
                </div>
                <div className={styles.otpRow}>
                  <input
                    id="prof-email-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Nhập mã"
                    value={emailOtp}
                    onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <button
                    type="button"
                    className={styles.otpActionBtn}
                    onClick={handleRequestEmailOtp}
                    disabled={emailSending || emailCountdown > 0 || !newEmail.includes('@')}
                  >
                    {emailSending
                      ? 'Đang gửi...'
                      : emailCountdown > 0
                        ? `${emailCountdown}s`
                        : emailOtpSent
                          ? 'Gửi lại mã'
                          : 'Lấy mã'}
                  </button>
                </div>
                {emailOtpSent && (
                  <p className={styles.otpHelpText}>
                    Mã OTP đã gửi đến email <strong>{newEmail}</strong>
                    {emailDemoOtp ? (
                      <>
                        : <strong>{emailDemoOtp}</strong>
                      </>
                    ) : null}
                  </p>
                )}
              </div>

              <div>
                <button
                  type="submit"
                  className={styles.primaryBtn}
                  disabled={emailSaving || !emailOtpSent || emailOtp.trim().length < 6}
                >
                  {emailSaving ? 'Đang xác nhận...' : 'Xác nhận & Cập nhật Email'}
                </button>
              </div>
            </form>
          </div>

          {/* Card 3: Đổi mật khẩu */}
          <div className={styles.card}>
            <h3 className={styles.title} style={{ fontSize: '1.22rem', marginBottom: '6px' }}>
              Đổi mật khẩu
            </h3>
            <p className={styles.subtitle}>
              Sau khi đổi mật khẩu thành công, toàn bộ phiên đăng nhập cũ sẽ bị thu hồi và yêu cầu đăng nhập lại.
            </p>

            {pwdError && (
              <div role="alert" className={styles.alertError}>
                {pwdError}
              </div>
            )}

            <form className={styles.form} onSubmit={handlePasswordSubmit}>
              <div className={styles.field}>
                <label htmlFor="pwd-current">
                  Mật khẩu hiện tại <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <PasswordInput
                  id="pwd-current"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại"
                  autoComplete="current-password"
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="pwd-new">
                  Mật khẩu mới <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <PasswordInput
                  id="pwd-new"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 8 ký tự"
                  autoComplete="new-password"
                  minLength={8}
                  showStrength
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="pwd-confirm">
                  Xác nhận mật khẩu mới <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <PasswordInput
                  id="pwd-confirm"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  autoComplete="new-password"
                  minLength={8}
                />
              </div>

              <div>
                <button type="submit" className={styles.primaryBtn} disabled={pwdSaving}>
                  {pwdSaving ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Pop-up thay đổi Số điện thoại có xác thực OTP */}
      {phoneModalOpen && (
        <div
          className={styles.phoneModalBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPhoneModalOpen(false);
          }}
        >
          <div className={styles.phoneModalCard} role="dialog" aria-label="Thay đổi số điện thoại">
            <button
              type="button"
              className={styles.phoneModalClose}
              aria-label="Đóng"
              onClick={() => setPhoneModalOpen(false)}
            >
              ✕
            </button>
            <h3 className={styles.title} style={{ fontSize: '1.22rem', marginBottom: '6px' }}>
              Thay đổi số điện thoại
            </h3>
            <p className={styles.subtitle}>
              Nhập số điện thoại mới và xác thực bằng mã OTP 6 số.
            </p>

            {phoneError && (
              <div role="alert" className={styles.alertError}>
                {phoneError}
              </div>
            )}

            <form className={styles.form} onSubmit={handleVerifyPhoneOtp}>
              <div className={styles.field}>
                <label htmlFor="modal-new-phone">
                  Số điện thoại mới <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  id="modal-new-phone"
                  type="tel"
                  required
                  placeholder="0912 345 678"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <div className={styles.otpLabelRow}>
                  <label htmlFor="modal-new-phone-otp">
                    Mã xác thực OTP <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  {phoneOtpSent && <span className={styles.otpSentBadge}>Đã gửi mã</span>}
                </div>
                <div className={styles.otpRow}>
                  <input
                    id="modal-new-phone-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Nhập mã"
                    value={phoneOtp}
                    onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <button
                    type="button"
                    className={styles.otpActionBtn}
                    onClick={handleRequestPhoneOtp}
                    disabled={phoneSending || phoneCountdown > 0 || newPhone.trim().length < 9}
                  >
                    {phoneSending
                      ? 'Đang gửi...'
                      : phoneCountdown > 0
                        ? `${phoneCountdown}s`
                        : phoneOtpSent
                          ? 'Gửi lại mã'
                          : 'Lấy mã'}
                  </button>
                </div>
                {phoneOtpSent && (
                  <p className={styles.otpHelpText}>
                    Mã OTP đã gửi đến SĐT <strong>{newPhone}</strong>
                    {phoneDemoOtp ? (
                      <>
                        : <strong>{phoneDemoOtp}</strong>
                      </>
                    ) : null}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className={styles.primaryBtn}
                disabled={phoneSaving || !phoneOtpSent || phoneOtp.trim().length < 6}
              >
                {phoneSaving ? 'Đang cập nhật...' : 'Xác nhận đổi số điện thoại'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
