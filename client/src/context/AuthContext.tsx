import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, ApiError, getStoredToken, registerUnauthorizedHandler, setStoredToken } from '../api/client';
import { useToast } from '../components/ToastProvider';
import type { User, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  taxRate: number;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
  hasRole: (...roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { notify } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [loading, setLoading] = useState<boolean>(() => Boolean(getStoredToken()));
  const [taxRate, setTaxRate] = useState<number>(0.16);
  const unauthorizedNotifiedRef = useRef(false);

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      logout();
      if (!unauthorizedNotifiedRef.current) {
        unauthorizedNotifiedRef.current = true;
        notify('Tu sesión expiró o dejó de ser válida. Inicia sesión nuevamente.', 'error');
        window.setTimeout(() => {
          unauthorizedNotifiedRef.current = false;
        }, 2000);
      }
    });
  }, [logout, notify]);

  useEffect(() => {
    api
      .getAuthConfig()
      .then((cfg) => {
        if (typeof cfg.taxRate === 'number' && Number.isFinite(cfg.taxRate) && cfg.taxRate >= 0) {
          setTaxRate(cfg.taxRate);
        }
      })
      .catch(() => {
        // Keep default 0.16 if config endpoint is temporarily unreachable
      });
  }, []);

  useEffect(() => {
    const current = getStoredToken();
    if (!current) {
      setToken(null);
      setLoading(false);
      return;
    }

    api
      .me()
      .then((res) => {
        setUser(res.user);
        setToken(current);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          setStoredToken(null);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    unauthorizedNotifiedRef.current = false;
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const hasRole = useCallback(
    (...roles: UserRole[]) => Boolean(user && roles.includes(user.role)),
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, loading, taxRate, login, logout, hasRole }),
    [user, token, loading, taxRate, login, logout, hasRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
