import React, { createContext, useCallback, useContext, useState } from 'react';
import { api, setAuthToken } from '../services/api';
import type { AuthUser } from '../types/datanova';

interface AuthContextValue {
  user: AuthUser | null;
  login: (email: string, password: string, portal: 'ADMIN' | 'JUDGE') => Promise<AuthUser>;
  setupAdmin: (email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const login = useCallback(async (email: string, password: string, portal: 'ADMIN' | 'JUDGE') => {
    const res = await api.login(email, password, portal);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const setupAdmin = useCallback(async (email: string, password: string) => {
    const res = await api.setupAdmin(email, password);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, setupAdmin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
