import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { USER_ROLES } from "@/constants/roles";

export default function BillingStaffLayout({ children }: { children: ReactNode }) {
  return <RoleGuard allowedRoles={[USER_ROLES.BILLING_STAFF]}>{children}</RoleGuard>;
}
