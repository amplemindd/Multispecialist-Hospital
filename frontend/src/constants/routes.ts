import type { UserRole } from "@/constants/roles";

export const AUTH_ROUTES = {
  LOGIN: "/login",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
  UNAUTHORIZED: "/unauthorized",
} as const;

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  SUPER_ADMIN: "/super-admin/dashboard",
  DOCTOR: "/doctor/dashboard",
  RECEPTIONIST: "/receptionist/dashboard",
  FLOOR_STAFF: "/floor-staff/dashboard",
  LAB_TECH: "/lab-tech/dashboard",
  BILLING_STAFF: "/billing-staff/dashboard",
};

export function getRoleHomeRoute(role: UserRole): string {
  return ROLE_HOME_ROUTES[role];
}
