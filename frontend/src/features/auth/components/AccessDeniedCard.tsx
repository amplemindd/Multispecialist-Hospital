"use client";

import { useRouter } from "next/navigation";
import { Shield } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AUTH_ROUTES, getRoleHomeRoute } from "@/constants/routes";
import { Button } from "@/components/ui/Button";

export function AccessDeniedCard() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();

  const handleReturnToSignIn = async () => {
    if (isAuthenticated) {
      await logout();
      return;
    }
    router.replace(AUTH_ROUTES.LOGIN);
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F7F7F5] px-4 py-10">
      <div className="flex w-full max-w-[480px] flex-col items-center gap-[14px] rounded-[18px] border border-[#E6E7E4] bg-white px-[32px] pb-[38px] pt-[42px] text-center shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:px-[44px]">
        <div className="flex h-[58px] w-[58px] items-center justify-center rounded-[14px] border border-[#EEC7C7] bg-[#FEF1F1]">
          <Shield className="h-[26px] w-[26px] text-[#B42318]" aria-hidden="true" />
        </div>

        <span className="text-[10px] font-bold tracking-[0.06em] text-[#B42318]">
          RBAC VERIFICATION &nbsp;·&nbsp; ACCESS DENIED
        </span>

        <h1 className="font-heading text-[21px] font-bold leading-snug tracking-[-0.01em] text-[#111827]">
          You Don&apos;t Have Access to This Area
        </h1>

        <p className="text-[12.5px] leading-[19px] text-[#5B6670]">
          Your current account role is not authorized to open this area. Contact your
          system administrator if this is unexpected.
        </p>

        <div className="mt-[6px] flex flex-wrap items-center justify-center gap-[10px]">
          <Button
            type="button"
            variant="dark"
            onClick={() => void handleReturnToSignIn()}
            className="px-[22px] text-[12.5px]"
          >
            Return to Sign In
          </Button>
          {isAuthenticated && user && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.replace(getRoleHomeRoute(user.role))}
              className="px-[18px] text-[12.5px]"
            >
              Go to My Workspace
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
