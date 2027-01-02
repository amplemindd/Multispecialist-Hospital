"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CreateUserForm } from "@/features/users/components/CreateUserForm";
import { useCreateUser } from "@/features/users/hooks/useUsers";
import { useFloors } from "@/features/floors/hooks/useFloors";
import type { CreateUserFormValues } from "@/features/users/schemas/user.schemas";
import { PageHeader } from "@/components/shared/PageHeader";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";

export default function CreateUserPage() {
  const router = useRouter();
  const { data: floors = [] } = useFloors();
  const createMutation = useCreateUser();

  const handleCreate = async (
    values: CreateUserFormValues & { allowed_floor_ids: string[] }
  ) => {
    const created = await createMutation.mutateAsync({
      username: values.username.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
      role: values.role,
      allowed_floor_ids: values.allowed_floor_ids,
    });
    toast.success("User account created successfully.");
    router.push(SUPER_ADMIN_ROUTES.userDetail(created.id));
  };

  return (
    <div>
      <PageHeader
        title="Create User Account"
        description="Provision login credentials, role access, and assigned floors."
        backHref={SUPER_ADMIN_ROUTES.USERS}
        backLabel="Back to User Management"
      />
      <div className="max-w-[760px] rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
        <CreateUserForm
          floors={floors}
          onSubmitValues={handleCreate}
          onCancel={() => router.push(SUPER_ADMIN_ROUTES.USERS)}
        />
      </div>
    </div>
  );
}
