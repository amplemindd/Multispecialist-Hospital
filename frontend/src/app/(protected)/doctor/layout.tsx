import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { USER_ROLES } from "@/constants/roles";

export default function DoctorLayout({ children }: { children: ReactNode }) {
  return <RoleGuard allowedRoles={[USER_ROLES.DOCTOR]}>{children}</RoleGuard>;
}
