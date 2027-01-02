"use client";

import { LogOut, Plus, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_LABELS, type UserRole } from "@/constants/roles";
import { Button } from "@/components/ui/Button";
import { ChangePasswordForm } from "@/features/auth/components/ChangePasswordForm";

interface RoleWorkspacePlaceholderProps {
  role: UserRole;
  heading: string;
}

export function RoleWorkspacePlaceholder({
  role,
  heading,
}: RoleWorkspacePlaceholderProps) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      <header className="border-b border-[#E6E7E4] bg-[#FCFCFB]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-[10px]">
            <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-[#0F5E5B]">
              <Plus className="h-[17px] w-[17px] stroke-[3] text-white" aria-hidden="true" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-heading text-[16px] font-bold text-[#111827]">MHMS</span>
              <span className="mt-[2px] text-[9px] font-semibold tracking-[0.06em] text-[#5B6670]">
                {ROLE_LABELS[role].toUpperCase()}
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="dangerOutline"
            className="h-[36px] px-4 text-[12px]"
            onClick={() => void logout()}
          >
            <LogOut className="h-[14px] w-[14px]" aria-hidden="true" />
            Logout
          </Button>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-5 px-6 py-8">
        <section className="rounded-[12px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="inline-flex w-fit items-center gap-1.5 text-[10.5px] font-bold tracking-[0.06em] text-[#0F5E5B]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                AUTHENTICATED SESSION
              </span>
              <h1 className="font-heading text-[22px] font-bold text-[#111827]">
                {heading}
              </h1>
              <p className="text-[13px] text-[#5B6670]">
                Signed in as{" "}
                <span className="font-semibold text-[#111827]">{user?.username}</span>{" "}
                ({user?.email})
              </p>
            </div>
            <span className="inline-flex items-center rounded-full border border-[#D2E6E4] bg-[#EBF5F4] px-3 py-1 text-[11px] font-semibold text-[#0F5E5B]">
              {user ? ROLE_LABELS[user.role] : ROLE_LABELS[role]} · {user?.status ?? "ACTIVE"}
            </span>
          </div>
        </section>

        <section className="rounded-[12px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <h2 className="mb-4 font-heading text-[15.5px] font-bold text-[#111827]">
            Change Password
          </h2>
          <ChangePasswordForm />
        </section>
      </main>
    </div>
  );
}
