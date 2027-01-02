import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { SuperAdminShell } from "@/components/layout/SuperAdminShell";
import { USER_ROLES } from "@/constants/roles";

export default function SuperAdminLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={[USER_ROLES.SUPER_ADMIN]}>
      <SuperAdminShell>{children}</SuperAdminShell>
    </RoleGuard>
  );
}
