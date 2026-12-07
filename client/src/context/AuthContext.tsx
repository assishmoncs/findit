import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { AuthUser, CollegeSummary } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  college: CollegeSummary | null;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  setSession: (user: AuthUser, college: CollegeSummary | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [college, setCollege] = useState<CollegeSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await api.me();
      setUser(res.data.user);
      setCollege(res.data.college || null);
    } catch {
      setUser(null);
      setCollege(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const setSession = useCallback((nextUser: AuthUser, nextCollege: CollegeSummary | null) => {
    setUser(nextUser);
    setCollege(nextCollege);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setCollege(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, college, loading, refreshAuth, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
