"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CreateStaffForm } from "@/features/staff/components/CreateStaffForm";
import { useCreateStaff } from "@/features/staff/hooks/useStaff";
import { useDepartments } from "@/features/departments/hooks/useDepartments";
import type { CreateStaffPayload } from "@/features/staff/types/staff.types";
import { PageHeader } from "@/components/shared/PageHeader";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";

export default function CreateStaffPage() {
  const router = useRouter();
  const { data: departments = [] } = useDepartments();
  const createMutation = useCreateStaff();

  const handleSubmit = async (payload: CreateStaffPayload) => {
    const result = await createMutation.mutateAsync(payload);
    toast.success("Staff member registered successfully.");
    router.push(SUPER_ADMIN_ROUTES.staffDetail(result.staff.id));
  };

  return (
    <div>
      <PageHeader
        title="Register Staff Member"
        description="Create a staff or doctor profile along with their hospital login account."
        backHref={SUPER_ADMIN_ROUTES.STAFF}
        backLabel="Back to Staff List"
      />
      <CreateStaffForm
        departments={departments}
        onSubmitPayload={handleSubmit}
        onCancel={() => router.push(SUPER_ADMIN_ROUTES.STAFF)}
      />
    </div>
  );
}
