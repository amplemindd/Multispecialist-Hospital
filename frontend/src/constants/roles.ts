export const USER_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  RECEPTIONIST: "RECEPTIONIST",
  DOCTOR: "DOCTOR",
  FLOOR_STAFF: "FLOOR_STAFF",
  LAB_TECH: "LAB_TECH",
  BILLING_STAFF: "BILLING_STAFF",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const ALL_USER_ROLES: readonly UserRole[] = Object.values(USER_ROLES);

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  RECEPTIONIST: "Receptionist",
  DOCTOR: "Doctor",
  FLOOR_STAFF: "Floor Staff",
  LAB_TECH: "Lab Technician",
  BILLING_STAFF: "Billing Staff",
};

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && value in USER_ROLES;
}
