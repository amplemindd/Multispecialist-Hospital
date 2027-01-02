"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { format } from "date-fns";
import { Menu } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ROLE_LABELS } from "@/constants/roles";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";
import { getInitials } from "@/lib/formatters";

const ROUTE_TITLES: Array<{ prefix: string; label: string }> = [
  { prefix: SUPER_ADMIN_ROUTES.DASHBOARD, label: "Super Admin Dashboard" },
  { prefix: SUPER_ADMIN_ROUTES.FLOORS, label: "Floors Management" },
  { prefix: SUPER_ADMIN_ROUTES.WARDS_BEDS, label: "Wards & Beds" },
  { prefix: SUPER_ADMIN_ROUTES.DEPARTMENTS, label: "Department Management" },
  { prefix: SUPER_ADMIN_ROUTES.USERS, label: "User Management" },
  { prefix: SUPER_ADMIN_ROUTES.STAFF, label: "Staff & Doctor Management" },
  { prefix: SUPER_ADMIN_ROUTES.LAB_ORDERS, label: "Lab Orders" },
  { prefix: SUPER_ADMIN_ROUTES.PAYROLL, label: "Salary & Payroll" },
  { prefix: SUPER_ADMIN_ROUTES.AUDIT_LOGS, label: "Audit Logs" },
  { prefix: SUPER_ADMIN_ROUTES.PROFILE, label: "My Profile & Settings" },
];

interface TopbarProps {
  onOpenMobileNav: () => void;
}

export function Topbar({ onOpenMobileNav }: TopbarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const currentSection =
    ROUTE_TITLES.find((entry) => pathname.startsWith(entry.prefix))?.label ??
    "Super Admin";

  const displayName = user?.staff?.first_name
    ? `${user.staff.first_name} ${user.staff.last_name ?? ""}`.trim()
    : user?.username ?? "Super Admin";

  const todayLabel = format(new Date(), "EEEE, dd MMM yyyy");

  return (
    <header className="sticky top-0 z-20 flex h-[68px] shrink-0 items-center justify-between gap-4 border-b border-[#E6E7E4] bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E6E7E4] bg-white text-[#374151] hover:bg-[#F7F7F5] lg:hidden"
        >
          <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <p className="truncate font-heading text-[15px] font-semibold tracking-[-0.01em] text-[#111827]">
            {currentSection}
          </p>
          <p className="hidden truncate text-[11.5px] text-[#6B7280] sm:block">
            Multispeciality Hospital Management System
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-4">
        <span className="hidden text-[12px] font-medium text-[#5B6670] md:inline">
          {todayLabel}
        </span>

        <Link
          href={SUPER_ADMIN_ROUTES.PROFILE}
          className="flex items-center gap-2.5 rounded-[9px] border border-[#E6E7E4] bg-[#FCFCFB] py-1 pl-1.5 pr-3 transition-colors hover:bg-[#F4F4F2]"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EBF5F4] text-[11px] font-semibold text-[#0F5E5B]">
            {getInitials(displayName)}
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="max-w-[140px] truncate text-[12px] font-semibold text-[#111827]">
              {displayName}
            </p>
            <p className="text-[10.5px] text-[#5B6670]">
              {user ? ROLE_LABELS[user.role] : "Super Admin"}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
}
