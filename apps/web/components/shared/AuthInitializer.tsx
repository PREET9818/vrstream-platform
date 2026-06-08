'use client';
import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { setTokens } from '@/lib/api';

export function AuthInitializer() {
  const { tokens, user, logout } = useAuthStore();
  const initialized = useRef(false);

  // Run immediately on mount — before any API calls
  if (!initialized.current && typeof window !== 'undefined') {
    initialized.current = true;
    try {
      const stored = localStorage.getItem('vrstream-auth');
      if (stored) {
        const parsed = JSON.parse(stored);
        const t = parsed?.state?.tokens;
        if (t?.accessToken) {
          const payload = JSON.parse(atob(t.accessToken.split('.')[1]));
          const isExpired = payload.exp * 1000 < Date.now();
          if (!isExpired) {
            setTokens(t);
          }
        }
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (tokens?.accessToken) {
      try {
        const payload = JSON.parse(atob(tokens.accessToken.split('.')[1]));
        const isExpired = payload.exp * 1000 < Date.now();
        if (isExpired) {
          logout();
          setTokens(null);
        } else {
          setTokens(tokens);
        }
      } catch {
        logout();
        setTokens(null);
      }
    }

    const onLogout = () => {
      logout();
      setTokens(null);
    };

    const onTokens = (e: Event) => {
      const newTokens = (e as CustomEvent).detail;
      useAuthStore.getState().setTokens(newTokens);
      setTokens(newTokens);
    };

    window.addEventListener('vrstream:logout', onLogout);
    window.addEventListener('vrstream:tokens', onTokens);

    return () => {
      window.removeEventListener('vrstream:logout', onLogout);
      window.removeEventListener('vrstream:tokens', onTokens);
    };
  }, [tokens, logout]);

  return null;
}