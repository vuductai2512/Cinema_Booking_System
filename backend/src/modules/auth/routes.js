import { Router } from 'express';
import { requireAuth } from '../../shared/middlewares/auth.js';
import {
  handleChangePassword,
  handleGetMe,
  handleGetSessionState,
  handleLogin,
  handleLogout,
  handleRegister,
  handleRequestForgotOtp,
  handleRequestProfileEmailOtp,
  handleRequestProfilePhoneOtp,
  handleRequestRegisterOtp,
  handleResetPasswordWithOtp,
  handleUpdateProfile,
  handleVerifyProfileEmailOtp,
  handleVerifyProfilePhoneOtp,
  handleVerifyRegisterOtp,
} from './controllers/authController.js';

const router = Router();

// M1: Tài khoản, xác thực và quản lý hồ sơ — TV1.
router.post('/auth/register/request-otp', handleRequestRegisterOtp);
router.post('/auth/register/verify-otp', handleVerifyRegisterOtp);
router.post('/auth/forgot/request-otp', handleRequestForgotOtp);
router.post('/auth/forgot/reset-password', handleResetPasswordWithOtp);
router.post('/auth/register', handleRegister);
router.post('/auth/login', handleLogin);
router.post('/auth/logout', handleLogout);
router.get('/auth/session', handleGetSessionState);
router.get('/auth/me', requireAuth, handleGetMe);
router.patch('/me', requireAuth, handleUpdateProfile);
router.post('/me/email/request-otp', requireAuth, handleRequestProfileEmailOtp);
router.post('/me/email/verify-otp', requireAuth, handleVerifyProfileEmailOtp);
router.post('/me/phone/request-otp', requireAuth, handleRequestProfilePhoneOtp);
router.post('/me/phone/verify-otp', requireAuth, handleVerifyProfilePhoneOtp);
router.post('/me/change-password', requireAuth, handleChangePassword);

export default router;
