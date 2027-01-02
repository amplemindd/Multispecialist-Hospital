"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BedDouble,
  Building2,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  Layers,
  LogOut,
  ShieldCheck,
  UserCog,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ROLE_LABELS } from "@/constants/roles";
import { AUTH_ROUTES } from "@/constants/routes";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";
import { getInitials } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  matchPrefix?: string;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: "OVERVIEW",
    items: [
      {
        label: "Dashboard",
        href: SUPER_ADMIN_ROUTES.DASHBOARD,
        icon: LayoutDashboard,
      },
    ],
  },
  {
    heading: "HOSPITAL MANAGEMENT",
    items: [
      {
        label: "Floors Management",
        href: SUPER_ADMIN_ROUTES.FLOORS,
        icon: Layers,
      },
      {
        label: "Wards & Beds",
        href: SUPER_ADMIN_ROUTES.WARDS_BEDS,
        icon: BedDouble,
      },
      {
        label: "Department Management",
        href: SUPER_ADMIN_ROUTES.DEPARTMENTS,
        icon: Building2,
      },
    ],
  },
  {
    heading: "STAFF & ACCESS",
    items: [
      {
        label: "User Management",
        href: SUPER_ADMIN_ROUTES.USERS,
        icon: UserCog,
      },
      {
        label: "Staff & Doctor Management",
        href: SUPER_ADMIN_ROUTES.STAFF,
        icon: Users,
      },
    ],
  },
  {
    heading: "LAB MANAGEMENT",
    items: [
      {
        label: "Lab Orders",
        href: SUPER_ADMIN_ROUTES.LAB_ORDERS,
        icon: FlaskConical,
      },
    ],
  },
  {
    heading: "FINANCE",
    items: [
      {
        label: "Salary & Payroll",
        href: SUPER_ADMIN_ROUTES.PAYROLL,
        icon: Wallet,
      },
    ],
  },
  {
    heading: "SYSTEM",
    items: [
      {
        label: "Audit Logs",
        href: SUPER_ADMIN_ROUTES.AUDIT_LOGS,
        icon: ClipboardList,
      },
    ],
  },
];

interface SidebarProps {
  onNavigate?: () => void;
  onCloseMobile?: () => void;
}

export function Sidebar({ onNavigate, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const handleLogout = async () => {
    await logout();
    router.replace(AUTH_ROUTES.LOGIN);
  };

  const displayName = user?.staff?.first_name
    ? `${user.staff.first_name} ${user.staff.last_name ?? ""}`.trim()
    : user?.username ?? "Super Admin";

  return (
    <aside className="flex h-full w-[252px] shrink-0 flex-col border-r border-[#E6E7E4] bg-[#FCFCFB]">
      <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-[#EFEFED] px-5">
        <Link
          href={SUPER_ADMIN_ROUTES.DASHBOARD}
          onClick={onNavigate}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#0F5E5B] text-white">
            <Activity className="h-[17px] w-[17px]" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <p className="font-heading text-[15px] font-bold tracking-[-0.02em] text-[#111827]">
              MHMS
            </p>
            <p className="text-[10.5px] font-medium text-[#6B7280]">
              Hospital Administration
            </p>
          </div>
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-[8px] p-1.5 text-[#6B7280] hover:bg-[#F1F1EF] hover:text-[#111827] lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label="Super Admin navigation"
        className="flex-1 overflow-y-auto px-3 py-4"
      >
        <div className="flex flex-col gap-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-[0.06em] text-[#8B949E]">
                {group.heading}
              </p>
              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        className={cn(
                          "group relative flex items-center gap-2.5 rounded-[8px] border px-2.5 py-2 text-[12.5px] font-medium transition-colors",
                          active
                            ? "border-[#D2E6E4] bg-[#EBF5F4] font-semibold text-[#0F4C4A]"
                            : "border-transparent text-[#374151] hover:bg-[#F3F3F1] hover:text-[#111827]"
                        )}
                      >
                        {active && (
                          <span
                            className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#0F5E5B]"
                            aria-hidden="true"
                          />
                        )}
                        <Icon
                          className={cn(
                            "h-[16px] w-[16px] shrink-0",
                            active
                              ? "text-[#0F5E5B]"
                              : "text-[#6B7280] group-hover:text-[#374151]"
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="shrink-0 border-t border-[#EFEFED] p-3">
        <Link
          href={SUPER_ADMIN_ROUTES.PROFILE}
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-2.5 rounded-[10px] border p-2.5 transition-colors",
            isActive(SUPER_ADMIN_ROUTES.PROFILE)
              ? "border-[#D2E6E4] bg-[#EBF5F4]"
              : "border-[#E6E7E4] bg-white hover:bg-[#F7F7F5]"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F5E5B] text-[11px] font-semibold text-white">
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-[#111827]">
              My Profile
            </p>
            <p className="flex items-center gap-1 truncate text-[10.5px] text-[#5B6670]">
              <ShieldCheck className="h-3 w-3 shrink-0 text-[#0F5E5B]" aria-hidden="true" />
              ACCOUNT · {user ? ROLE_LABELS[user.role] : "Super Admin"}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-[8px] border border-[#E6E7E4] bg-white px-3 py-2 text-[12px] font-semibold text-[#B42318] transition-colors hover:border-[#EED5D5] hover:bg-[#FEF7F7]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Logout
        </button>
      </div>
    </aside>
  );
}
