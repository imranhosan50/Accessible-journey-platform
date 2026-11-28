import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ApiError, api, getToken, setToken } from '../lib/api';
import type { Preferences, User } from '../types';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  savePreferences: (preferences: Partial<Preferences>) => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const sessionVersion = useRef(0);

  const refresh = useCallback(async () => {
    const version = sessionVersion.current;
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const result = await api.me();
      if (version === sessionVersion.current) setUser(result.user);
    } catch (error) {
      // A temporary network/server failure must not destroy a valid session.
      if (error instanceof ApiError && error.status === 401) {
        setToken(null);
        if (version === sessionVersion.current) setUser(null);
      }
    } finally {
      if (version === sessionVersion.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.login({ email, password });
    sessionVersion.current += 1;
    setToken(result.token);
    setUser(result.user);
    setLoading(false);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const result = await api.register({ name, email, password });
    sessionVersion.current += 1;
    setToken(result.token);
    setUser(result.user);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    sessionVersion.current += 1;
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  const savePreferences = useCallback(async (preferences: Partial<Preferences>) => {
    const result = await api.updatePreferences(preferences);
    setUser(result.user);
  }, []);

  const value = useMemo(() => ({
    user, loading, login, register, logout, savePreferences, refresh
  }), [user, loading, login, register, logout, savePreferences, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
