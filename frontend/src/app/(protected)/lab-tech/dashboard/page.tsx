import { USER_ROLES } from "@/constants/roles";
import { RoleWorkspacePlaceholder } from "@/components/auth/RoleWorkspacePlaceholder";

export default function LabTechDashboardPage() {
  return (
    <RoleWorkspacePlaceholder
      role={USER_ROLES.LAB_TECH}
      heading="Lab Technician Dashboard"
    />
  );
}
