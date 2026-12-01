"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/contexts/AuthContext";

export type Role = "USER" | "ADMIN" | "SUPER_ADMIN";

interface RequireRoleProps {
  children: React.ReactNode;
  roles: Role[];
  fallback?: string; // route de redirection si accès refusé
}

export function RequireRole({ children, roles, fallback = "/login" }: RequireRoleProps) {
  const { user, loading } = useAuthContext();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push(fallback);
      return;
    }
    if (!roles.includes(user.role as Role)) {
      router.push(fallback);
    }
  }, [user, loading, roles, router, fallback]);

  if (loading || !user) return null;

  return <>{children}</>;
}
