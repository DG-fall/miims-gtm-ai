"use client";

import { useCallback, useEffect, useState } from "react";
import { User } from "@/types/domain";
import { getMe, login, logout, register } from "@/services/auth";
import { getToken } from "@/services/api";

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

interface UseAuthReturn extends AuthState {
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

export function useAuth(): UseAuthReturn {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  // Try to load the current user on mount if a token exists
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setState((s) => ({ ...s, loading: false }));
      return;
    }

    getMe()
      .then((user) => setState({ user, loading: false, error: null }))
      .catch(() => {
        setState({ user: null, loading: false, error: null });
      });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      await login({ email, password });
      const user = await getMe();
      setState({ user, loading: false, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur de connexion";
      setState({ user: null, loading: false, error: message });
      throw err;
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      await register({ email, password });
      await login({ email, password });
      const user = await getMe();
      setState({ user, loading: false, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur d'inscription";
      setState({ user: null, loading: false, error: message });
      throw err;
    }
  }, []);

  const signOut = useCallback(() => {
    logout();
    setState({ user: null, loading: false, error: null });
  }, []);

  return { ...state, signIn, signUp, signOut };
}
