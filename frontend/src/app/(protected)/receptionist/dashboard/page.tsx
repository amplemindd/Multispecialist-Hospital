import { USER_ROLES } from "@/constants/roles";
import { RoleWorkspacePlaceholder } from "@/components/auth/RoleWorkspacePlaceholder";

export default function ReceptionistDashboardPage() {
  return (
    <RoleWorkspacePlaceholder
      role={USER_ROLES.RECEPTIONIST}
      heading="Receptionist Dashboard"
    />
  );
}
