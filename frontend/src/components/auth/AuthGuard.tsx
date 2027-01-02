"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { AUTH_ROUTES } from "@/constants/routes";
import { FullScreenLoader } from "@/components/ui/Spinner";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(AUTH_ROUTES.LOGIN);
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return <FullScreenLoader label="Checking your session..." />;
  }

  if (!isAuthenticated) {
    return <FullScreenLoader label="Redirecting to sign in..." />;
  }

  return <>{children}</>;
}
