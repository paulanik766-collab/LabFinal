import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiFetch,
  clearAuthSession,
  getAuthToken,
  getSessionExpiresAt,
  setAuthSession,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState('');

  const logout = useCallback((message = '') => {
    clearAuthSession();
    setUser(null);
    if (message) {
      setSessionMessage(message);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await apiFetch('/api/auth/me');
      setUser(data.user);
    } catch {
      clearAuthSession();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Automatically expire client session after 20 minutes (matching backend JWT exp).
  useEffect(() => {
    if (!user) return undefined;
    const expiresAt = getSessionExpiresAt();
    const remainingMs = expiresAt - Date.now();
    if (remainingMs <= 0) {
      logout('Session expired after 20 minutes. Please log in again.');
      return undefined;
    }
    const timer = setTimeout(() => {
      logout('Session expired after 20 minutes. Please log in again.');
    }, remainingMs);
    return () => clearTimeout(timer);
  }, [user, logout]);

  // Listen for 401 responses from apiFetch.
  useEffect(() => {
    function handleExpired(e) {
      logout(e.detail || 'Session expired. Please log in again.');
    }
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, [logout]);

  async function login(email, password) {
    setSessionMessage('');
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthSession(data.token, data.expiresAt);
    setUser(data.user);
    return data.user;
  }

  async function register({ name, email, student_id, password }) {
    setSessionMessage('');
    const data = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, student_id, password }),
    });
    setAuthSession(data.token, data.expiresAt);
    setUser(data.user);
    return data.user;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionMessage,
        clearSessionMessage: () => setSessionMessage(''),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
