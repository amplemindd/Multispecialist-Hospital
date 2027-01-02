"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { AUTH_ROUTES, getRoleHomeRoute } from "@/constants/routes";
import { FullScreenLoader } from "@/components/ui/Spinner";

export default function HomePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated && user) {
      router.replace(getRoleHomeRoute(user.role));
      return;
    }
    router.replace(AUTH_ROUTES.LOGIN);
  }, [isLoading, isAuthenticated, user, router]);

  return <FullScreenLoader label="Loading MHMS..." />;
}
