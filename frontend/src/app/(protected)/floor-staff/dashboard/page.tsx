import { USER_ROLES } from "@/constants/roles";
import { RoleWorkspacePlaceholder } from "@/components/auth/RoleWorkspacePlaceholder";

export default function FloorStaffDashboardPage() {
  return (
    <RoleWorkspacePlaceholder
      role={USER_ROLES.FLOOR_STAFF}
      heading="Floor Staff Dashboard"
    />
  );
}
