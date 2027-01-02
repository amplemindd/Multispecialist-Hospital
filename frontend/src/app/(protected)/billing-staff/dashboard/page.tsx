import { USER_ROLES } from "@/constants/roles";
import { RoleWorkspacePlaceholder } from "@/components/auth/RoleWorkspacePlaceholder";

export default function BillingStaffDashboardPage() {
  return (
    <RoleWorkspacePlaceholder
      role={USER_ROLES.BILLING_STAFF}
      heading="Billing Staff Dashboard"
    />
  );
}
