import { USER_ROLES } from "@/constants/roles";
import { RoleWorkspacePlaceholder } from "@/components/auth/RoleWorkspacePlaceholder";

export default function DoctorDashboardPage() {
  return (
    <RoleWorkspacePlaceholder
      role={USER_ROLES.DOCTOR}
      heading="Doctor Dashboard"
    />
  );
}
