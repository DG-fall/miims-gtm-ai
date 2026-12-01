"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { User } from "@/types/domain";
import { getMe, login, logout, register } from "@/services/auth";
import { ApiResponseError, clearToken, getToken } from "@/services/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    getMe()
      .then((u) => setUser(u))
      .catch((error) => {
        if (error instanceof ApiResponseError && error.status === 401) {
          clearToken();
        }
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await login({ email, password });
    const u = await getMe();
    setUser(u);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    await register({ email, password });
    await login({ email, password });
    const u = await getMe();
    setUser(u);
  }, []);

  const signOut = useCallback(() => {
    logout();
    setUser(null);
  }, []);

  const isAdmin = !!user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN");
  const isSuperAdmin = !!user && user.role === "SUPER_ADMIN";

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, isSuperAdmin, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthContext must be used within <AuthProvider>");
  return ctx;
}
