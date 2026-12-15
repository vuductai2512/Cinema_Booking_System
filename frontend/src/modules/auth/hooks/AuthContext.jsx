import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  changeMyPassword,
  fetchSessionState,
  loginAccount,
  logoutAccount,
  registerAccount,
  updateMyProfile,
} from '../api/authApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModal, setAuthModal] = useState({
    open: false,
    mode: 'login',
    redirectTo: null,
    message: '',
    email: '',
  });

  const openAuthModal = useCallback((mode = 'login', options = {}) => {
    setAuthModal({
      open: true,
      mode,
      redirectTo: options.redirectTo ?? null,
      message: options.message ?? '',
      email: options.email ?? '',
    });
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModal((prev) => ({ ...prev, open: false, message: '' }));
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const state = await fetchSessionState();
      setUser(state.user ?? null);
      return state.user ?? null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (credentials) => {
    const data = await loginAccount(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    return registerAccount(payload);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAccount();
    } finally {
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const updated = await updateMyProfile(payload);
    setUser(updated);
    return updated;
  }, []);

  const changePassword = useCallback(async (payload) => {
    const result = await changeMyPassword(payload);
    setUser(null);
    return result;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isStaff: user?.role === 'STAFF',
      authModal,
      openAuthModal,
      closeAuthModal,
      refreshSession,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
    }),
    [
      user,
      loading,
      authModal,
      openAuthModal,
      closeAuthModal,
      refreshSession,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth phải được dùng bên trong AuthProvider.');
  }
  return context;
}
