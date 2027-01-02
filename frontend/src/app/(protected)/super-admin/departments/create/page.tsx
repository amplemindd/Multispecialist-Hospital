"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DepartmentForm } from "@/features/departments/components/DepartmentForm";
import { useCreateDepartment } from "@/features/departments/hooks/useDepartments";
import type { DepartmentFormValues } from "@/features/departments/schemas/department.schemas";
import { PageHeader } from "@/components/shared/PageHeader";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";

export default function CreateDepartmentPage() {
  const router = useRouter();
  const createMutation = useCreateDepartment();

  const handleCreate = async (values: DepartmentFormValues) => {
    const headStaffId = values.head_staff_id?.trim() || null;
    await createMutation.mutateAsync({
      department_code: values.department_code,
      department_name: values.department_name,
      ...(values.description ? { description: values.description } : {}),
      ...(headStaffId ? { head_staff_id: headStaffId } : {}),
    });
    toast.success("Department created successfully.");
    router.push(SUPER_ADMIN_ROUTES.DEPARTMENTS);
  };

  return (
    <div>
      <PageHeader
        title="Add Department"
        description="Create a new hospital department."
        backHref={SUPER_ADMIN_ROUTES.DEPARTMENTS}
        backLabel="Back to Departments"
      />
      <div className="max-w-[680px] rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
        <DepartmentForm
          onSubmitValues={handleCreate}
          onCancel={() => router.push(SUPER_ADMIN_ROUTES.DEPARTMENTS)}
        />
      </div>
    </div>
  );
}
