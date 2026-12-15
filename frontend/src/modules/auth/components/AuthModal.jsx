import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../../shared/components/ToastProvider.jsx';
import {
  checkShowtimeAvailability,
  requestForgotOtp,
  requestRegisterOtp,
  resetPasswordWithOtp,
  verifyRegisterOtp,
} from '../api/authApi.js';
import { useAuth } from '../hooks/AuthContext.jsx';
import PasswordInput from './PasswordInput.jsx';
import styles from './AuthModal.module.css';

export default function AuthModal() {
  const { authModal, closeAuthModal, openAuthModal, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const dialogRef = useRef(null);

  // 'login' | 'register' | 'forgot'
  const [mode, setMode] = useState('login');

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isLocked, setIsLocked] = useState(false);

  // Register state (TaVivu inline OTP on same form)
  const [fullName, setFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [regDemoOtp, setRegDemoOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Forgot password state
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotDemoOtp, setForgotDemoOtp] = useState('');
  const [sendingForgotOtp, setSendingForgotOtp] = useState(false);
  const [forgotCountdown, setForgotCountdown] = useState(0);
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (authModal.open) {
      setMode(authModal.mode || 'login');
      setError('');
      setIsLocked(false);
      setSuccess(authModal.message || '');
      if (authModal.email) setIdentifier(authModal.email);
      setLoginPassword('');
      setRegPassword('');
      setRegConfirmPassword('');
      if (!dialog.open) dialog.showModal();
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
        if (dialog.open) dialog.close();
      };
    }
    if (dialog.open) dialog.close();
  }, [authModal]);

  useEffect(() => {
    if (otpCountdown <= 0) return undefined;
    const timer = window.setTimeout(() => setOtpCountdown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [otpCountdown]);

  useEffect(() => {
    if (forgotCountdown <= 0) return undefined;
    const timer = window.setTimeout(() => setForgotCountdown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [forgotCountdown]);

  if (!authModal.open) return null;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setIsLocked(false);
    setSuccess('');
    if (nextMode === 'login' || nextMode === 'register') {
      openAuthModal(nextMode, { redirectTo: authModal.redirectTo });
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setIsLocked(false);
    setSuccess('');
    setSubmitting(true);
    try {
      const signedInUser = await login({ identifier: identifier.trim(), password: loginPassword });
      const redirectTo = authModal.redirectTo;

      if (redirectTo && redirectTo.startsWith('/booking')) {
        const queryPart = redirectTo.split('?')[1] ?? '';
        const showtimeId = new URLSearchParams(queryPart).get('showtimeId');
        if (showtimeId) {
          try {
            const availability = await checkShowtimeAvailability(showtimeId);
            if (availability.started) {
              setError('Suất chiếu đã bắt đầu. Vui lòng chọn suất chiếu khác.');
              setSubmitting(false);
              return;
            }
            if (availability.soldOut) {
              setError('Suất chiếu này đã hết ghế. Vui lòng chọn suất chiếu khác.');
              setSubmitting(false);
              return;
            }
            closeAuthModal();
            toast.success(`Chào mừng ${signedInUser.fullName}!`);
            navigate(redirectTo, {
              state: {
                showtime: availability,
                cinema: availability.cinema,
                room: availability.room,
              },
            });
            return;
          } catch (checkErr) {
            if (checkErr.status === 404) {
              setError('Suất chiếu không tồn tại hoặc đã bị gỡ.');
              setSubmitting(false);
              return;
            }
          }
        }
      }

      closeAuthModal();
      toast.success(`Chào mừng trở lại, ${signedInUser.fullName}!`);
      if (redirectTo) {
        navigate(redirectTo);
      } else if (signedInUser.role === 'STAFF') {
        navigate('/staff/cinema');
      }
    } catch (err) {
      if (err.code === 'ACCOUNT_LOCKED' || err.status === 429) {
        setIsLocked(true);
      }
      setError(err.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestRegOtp = async () => {
    setError('');
    setSendingOtp(true);
    try {
      const result = await requestRegisterOtp({
        phone: regPhone.trim(),
        email: regEmail.trim() || undefined,
        fullName: fullName.trim() || undefined,
      });
      setRegPhone(result.phone);
      setOtpSent(true);
      setRegDemoOtp(result.demoOtp ?? '');
      if (result.demoOtp) setRegOtp(result.demoOtp);
      setOtpCountdown(60);
      toast.info(`Đã gửi mã OTP tới số ${result.phone}`);
    } catch (err) {
      setError(err.message || 'Không thể gửi mã OTP. Vui lòng kiểm tra số điện thoại.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleRegisterWithOtp = async (event) => {
    event.preventDefault();
    setError('');
    if (regPassword.length < 8) {
      setError('Mật khẩu phải có tối thiểu 8 ký tự.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await verifyRegisterOtp({
        fullName: fullName.trim(),
        phone: regPhone.trim(),
        email: regEmail.trim() || undefined,
        otp: regOtp.trim(),
        password: regPassword,
        confirmPassword: regConfirmPassword,
      });
      setMode('login');
      setIdentifier(created.phone || created.email);
      setLoginPassword('');
      setRegOtp('');
      setRegDemoOtp('');
      setOtpSent(false);
      setRegPassword('');
      setRegConfirmPassword('');
      setSuccess('Xác thực số điện thoại thành công! Tài khoản đã được tạo, mời bạn đăng nhập.');
      toast.success('Đăng ký tài khoản thành công!');
    } catch (err) {
      setError(err.message || 'Xác thực OTP thất bại. Vui lòng kiểm tra lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestForgotOtp = async () => {
    setError('');
    setSendingForgotOtp(true);
    try {
      const result = await requestForgotOtp({ phone: forgotPhone.trim() });
      setForgotPhone(result.phone);
      setForgotSent(true);
      setForgotDemoOtp(result.demoOtp ?? '');
      if (result.demoOtp) setForgotOtp(result.demoOtp);
      setForgotCountdown(60);
      toast.info(`Đã gửi mã OTP khôi phục tới ${result.phone}`);
    } catch (err) {
      setError(err.message || 'Không gửi được mã OTP khôi phục.');
    } finally {
      setSendingForgotOtp(false);
    }
  };

  const handleForgotReset = async (event) => {
    event.preventDefault();
    setError('');
    if (forgotNewPassword.length < 8) {
      setError('Mật khẩu mới phải có tối thiểu 8 ký tự.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await resetPasswordWithOtp({
        phone: forgotPhone.trim(),
        otp: forgotOtp.trim(),
        newPassword: forgotNewPassword,
        confirmPassword: forgotConfirmPassword,
      });
      setMode('login');
      setIdentifier(forgotPhone.trim());
      setLoginPassword('');
      setForgotSent(false);
      setForgotOtp('');
      setForgotDemoOtp('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setSuccess(result.message || 'Đặt lại mật khẩu thành công! Mời bạn đăng nhập.');
      toast.success('Đặt lại mật khẩu thành công!');
    } catch (err) {
      setError(err.message || 'Khôi phục mật khẩu thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmitReg = !submitting && regOtp.trim().length === 6;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label={
        mode === 'register'
          ? 'Đăng ký tài khoản TaCine'
          : mode === 'forgot'
            ? 'Khôi phục mật khẩu TaCine'
            : 'Đăng nhập TaCine'
      }
      onCancel={(event) => {
        event.preventDefault();
        closeAuthModal();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeAuthModal();
      }}
    >
      <div className={styles.inner}>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Đóng cửa sổ"
          onClick={closeAuthModal}
        >
          ✕
        </button>

        <div className={styles.brandRow}>
          <span className={styles.brandDot} aria-hidden="true" />
          <span className={styles.brandText}>TaCine · Tài khoản thành viên</span>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className={styles.tabs} role="tablist" aria-label="Chuyển đổi đăng nhập và đăng ký">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`${styles.tabBtn} ${mode === 'login' ? styles.tabActive : ''}`}
              onClick={() => switchMode('login')}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`${styles.tabBtn} ${mode === 'register' ? styles.tabActive : ''}`}
              onClick={() => switchMode('register')}
            >
              Đăng ký
            </button>
          </div>
        )}

        {mode === 'login' && (
          <>
            <h2 className={styles.heading}>Chào mừng đến với TaCine</h2>
            <p className={styles.sub}>Đăng nhập bằng Số điện thoại hoặc Email của bạn</p>

            {success && <div className={styles.alertSuccess}>{success}</div>}

            <form className={styles.form} onSubmit={handleLogin}>
              <div className={styles.field}>
                <label htmlFor="modal-login-id">
                  Số điện thoại hoặc Email <span className={styles.required}>*</span>
                </label>
                <input
                  id="modal-login-id"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="0912 345 678 hoặc ban@example.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="modal-login-password">
                  Mật khẩu <span className={styles.required}>*</span>
                </label>
                <PasswordInput
                  id="modal-login-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  autoComplete="current-password"
                />
              </div>

              <div className={styles.subRow}>
                <button
                  type="button"
                  className={styles.smallLink}
                  onClick={() => {
                    setError('');
                    setSuccess('');
                    setForgotSent(false);
                    setMode('forgot');
                  }}
                >
                  Quên mật khẩu?
                </button>
              </div>

              <button type="submit" className={styles.submitBtn} disabled={submitting}>
                {submitting && <span className={styles.spinner} aria-hidden="true" />}
                {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </button>

              {isLocked ? (
                <div role="alert" className={styles.lockoutBox}>
                  <strong>Tài khoản bị tạm khóa 15 phút!</strong>
                  <span>{error}</span>
                </div>
              ) : (
                error && (
                  <div role="alert" className={styles.warningBox}>
                    {error}
                  </div>
                )
              )}
            </form>
          </>
        )}

        {mode === 'register' && (
          <>
            <h2 className={styles.heading}>Chào mừng đến với TaCine</h2>
            <p className={styles.sub}>Đăng ký tài khoản bằng Số điện thoại</p>

            {error && (
              <div role="alert" className={styles.alertError}>
                {error}
              </div>
            )}

            <form className={styles.form} onSubmit={handleRegisterWithOtp}>
              <div className={styles.field}>
                <label htmlFor="modal-reg-name">
                  Họ và tên <span className={styles.required}>*</span>
                </label>
                <input
                  id="modal-reg-name"
                  type="text"
                  required
                  maxLength={120}
                  autoComplete="name"
                  placeholder="Nguyễn Văn A"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="modal-reg-phone">
                  Số điện thoại <span className={styles.required}>*</span>
                </label>
                <input
                  id="modal-reg-phone"
                  type="tel"
                  required
                  maxLength={25}
                  autoComplete="tel"
                  placeholder="0912 345 678"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                />
              </div>

              {/* Ô Mã xác thực OTP + Nút Lấy mã cùng chiều cao góc phải (giống TaVivu) */}
              <div className={styles.field}>
                <div className={styles.labelRow}>
                  <label htmlFor="modal-reg-otp">
                    Mã xác thực OTP <span className={styles.required}>*</span>
                  </label>
                  {otpSent && <span className={styles.otpBadgeSent}>Đã gửi mã</span>}
                </div>
                <div className={styles.otpRow}>
                  <input
                    id="modal-reg-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Nhập mã"
                    className={styles.otpInput}
                    value={regOtp}
                    onChange={(e) => setRegOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <button
                    type="button"
                    className={styles.otpBtn}
                    onClick={handleRequestRegOtp}
                    disabled={sendingOtp || otpCountdown > 0 || regPhone.trim().length < 9}
                    title={regPhone.trim().length < 9 ? 'Nhập SĐT để lấy mã' : 'Lấy mã OTP'}
                  >
                    {sendingOtp
                      ? 'Đang gửi...'
                      : otpCountdown > 0
                        ? `${otpCountdown}s`
                        : otpSent
                          ? 'Gửi lại mã'
                          : 'Lấy mã'}
                  </button>
                </div>
                {otpSent && (
                  <p className={styles.otpHelp}>
                    Mã OTP đã gửi đến SĐT <strong>{regPhone}</strong>
                    {regDemoOtp ? (
                      <>
                        : <strong>{regDemoOtp}</strong>
                      </>
                    ) : null}
                  </p>
                )}
              </div>

              <div className={styles.field}>
                <label htmlFor="modal-reg-email">
                  Email <span className={styles.optionalTag}>(Không bắt buộc)</span>
                </label>
                <input
                  id="modal-reg-email"
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                  placeholder="email@example.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="modal-reg-password">
                  Mật khẩu <span className={styles.required}>*</span>
                </label>
                <PasswordInput
                  id="modal-reg-password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Tối thiểu 8 ký tự"
                  autoComplete="new-password"
                  minLength={8}
                  showStrength
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="modal-reg-confirm">
                  Xác nhận mật khẩu <span className={styles.required}>*</span>
                </label>
                <PasswordInput
                  id="modal-reg-confirm"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu"
                  autoComplete="new-password"
                  minLength={8}
                />
              </div>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={!canSubmitReg}
                title={
                  regOtp.trim().length < 6
                    ? 'Vui lòng nhập đủ 6 chữ số mã OTP để kích hoạt nút đăng ký'
                    : 'Đăng ký tài khoản'
                }
              >
                {submitting && <span className={styles.spinner} aria-hidden="true" />}
                {submitting ? 'Đang đăng ký...' : 'Đăng ký tài khoản'}
              </button>
            </form>
          </>
        )}

        {mode === 'forgot' && (
          <>
            <h2 className={styles.heading}>Khôi phục mật khẩu</h2>
            <p className={styles.sub}>
              Nhập số điện thoại đã đăng ký để nhận mã OTP thiết lập mật khẩu mới.
            </p>

            {error && (
              <div role="alert" className={styles.alertError}>
                {error}
              </div>
            )}

            {!forgotSent ? (
              <div className={styles.form}>
                <div className={styles.field}>
                  <label htmlFor="modal-forgot-phone">
                    Số điện thoại tài khoản <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="modal-forgot-phone"
                    type="tel"
                    required
                    placeholder="0912 345 678"
                    value={forgotPhone}
                    onChange={(e) => setForgotPhone(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className={styles.submitBtn}
                  onClick={handleRequestForgotOtp}
                  disabled={sendingForgotOtp || forgotPhone.trim().length < 9}
                >
                  {sendingForgotOtp && <span className={styles.spinner} aria-hidden="true" />}
                  {sendingForgotOtp ? 'Đang gửi mã...' : 'Gửi mã khôi phục qua SĐT'}
                </button>
              </div>
            ) : (
              <form className={styles.form} onSubmit={handleForgotReset}>
                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label htmlFor="modal-forgot-otp">
                      Mã xác thực OTP <span className={styles.required}>*</span>
                    </label>
                    <span className={styles.otpBadgeSent}>Đã gửi tới {forgotPhone}</span>
                  </div>
                  <div className={styles.otpRow}>
                    <input
                      id="modal-forgot-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="Nhập mã"
                      className={styles.otpInput}
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                    <button
                      type="button"
                      className={styles.otpBtn}
                      onClick={handleRequestForgotOtp}
                      disabled={sendingForgotOtp || forgotCountdown > 0}
                    >
                      {sendingForgotOtp
                        ? 'Đang gửi...'
                        : forgotCountdown > 0
                          ? `${forgotCountdown}s`
                          : 'Gửi lại mã'}
                    </button>
                  </div>
                  {forgotDemoOtp && (
                    <p className={styles.otpHelp}>
                      Mã OTP khôi phục đã gửi đến SĐT <strong>{forgotPhone}</strong>:{' '}
                      <strong>{forgotDemoOtp}</strong>
                    </p>
                  )}
                </div>

                <div className={styles.field}>
                  <label htmlFor="modal-forgot-newpwd">
                    Mật khẩu mới <span className={styles.required}>*</span>
                  </label>
                  <PasswordInput
                    id="modal-forgot-newpwd"
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự"
                    autoComplete="new-password"
                    minLength={8}
                    showStrength
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="modal-forgot-confirm">
                    Xác nhận mật khẩu mới <span className={styles.required}>*</span>
                  </label>
                  <PasswordInput
                    id="modal-forgot-confirm"
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    autoComplete="new-password"
                    minLength={8}
                  />
                </div>

                <button type="submit" className={styles.submitBtn} disabled={submitting}>
                  {submitting && <span className={styles.spinner} aria-hidden="true" />}
                  {submitting ? 'Đang đặt lại mật khẩu...' : 'Đặt lại mật khẩu'}
                </button>
              </form>
            )}

            <button
              type="button"
              className={styles.backLink}
              onClick={() => {
                setError('');
                setMode('login');
              }}
            >
              ← Quay lại đăng nhập
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
