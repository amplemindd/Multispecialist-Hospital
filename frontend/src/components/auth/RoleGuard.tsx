"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { AUTH_ROUTES } from "@/constants/routes";
import type { UserRole } from "@/constants/roles";
import { FullScreenLoader } from "@/components/ui/Spinner";

interface RoleGuardProps {
  allowedRoles: readonly UserRole[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useAuth();

  const isAllowed = Boolean(user && allowedRoles.includes(user.role));

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace(AUTH_ROUTES.LOGIN);
      return;
    }
    if (!isAllowed) {
      router.replace(AUTH_ROUTES.UNAUTHORIZED);
    }
  }, [isLoading, isAuthenticated, isAllowed, router]);

  if (isLoading) {
    return <FullScreenLoader label="Verifying access..." />;
  }

  if (!isAuthenticated || !isAllowed) {
    return <FullScreenLoader label="Redirecting..." />;
  }

  return <>{children}</>;
}
