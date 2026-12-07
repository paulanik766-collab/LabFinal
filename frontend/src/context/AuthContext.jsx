import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getStubUserId, setStubUserId } from '../api/client';

const AuthContext = createContext(null);

// Shared skeleton AuthContext using the backend stub login middleware.
// Member 1 will replace this with real JWT login/register and 20-minute session expiry.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stubId, setStubIdState] = useState(getStubUserId());

  async function refreshUser() {
    setLoading(true);
    try {
      const data = await apiFetch('/api/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshUser();
  }, [stubId]);

  function switchStubUser(id) {
    setStubUserId(id);
    setStubIdState(String(id));
  }

  return (
    <AuthContext.Provider value={{ user, loading, stubId, switchStubUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
