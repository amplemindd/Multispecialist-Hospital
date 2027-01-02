import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { USER_ROLES } from "@/constants/roles";

export default function ReceptionistLayout({ children }: { children: ReactNode }) {
  return <RoleGuard allowedRoles={[USER_ROLES.RECEPTIONIST]}>{children}</RoleGuard>;
}
