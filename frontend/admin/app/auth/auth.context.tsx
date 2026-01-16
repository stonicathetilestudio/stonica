'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { AuthSession, LoginParams } from './auth.service';
import { authService } from './auth.service';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

type AuthContextValue = {
  status: AuthStatus;
  session: AuthSession | null;
  login: (params: LoginParams) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<AuthSession | null>(null);
  const refreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearRefreshTimer = useCallback(() => {
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
      refreshTimeoutRef.current = null;
    }
  }, []);

  const scheduleRefresh = useCallback(
    (nextSession: AuthSession) => {
      clearRefreshTimer();

      if (!nextSession.accessTokenExpiresAt) return;

      const refreshAt = nextSession.accessTokenExpiresAt - 60_000;
      const delayMs = refreshAt - Date.now();
      const runRefresh = () => {
        void authService
          .refreshToken()
          .then((updated) => {
            setSession(updated);
            setStatus('authenticated');
            scheduleRefresh(updated);
          })
          .catch(() => {
            setSession(null);
            setStatus('unauthenticated');
          });
      };

      refreshTimeoutRef.current = setTimeout(runRefresh, Math.max(0, delayMs));
    },
    [clearRefreshTimer],
  );

  const refreshToken = useCallback(async () => {
    const updated = await authService.refreshToken();
    setSession(updated);
    setStatus('authenticated');
    scheduleRefresh(updated);
  }, [scheduleRefresh]);

  const login = useCallback(
    async (params: LoginParams) => {
      const next = await authService.login(params);
      setSession(next);
      setStatus('authenticated');
      scheduleRefresh(next);
    },
    [scheduleRefresh],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      clearRefreshTimer();
      setSession(null);
      setStatus('unauthenticated');
    }
  }, [clearRefreshTimer]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const current = await authService.getCurrentUser();
        if (cancelled) return;

        if (!current) {
          setSession(null);
          setStatus('unauthenticated');
          return;
        }

        setSession(current);
        setStatus('authenticated');
        scheduleRefresh(current);
      } catch {
        if (cancelled) return;
        setSession(null);
        setStatus('unauthenticated');
      }
    })();

    return () => {
      cancelled = true;
      clearRefreshTimer();
    };
  }, [clearRefreshTimer, scheduleRefresh]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      login,
      logout,
      refreshToken,
    }),
    [login, logout, refreshToken, session, status],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
