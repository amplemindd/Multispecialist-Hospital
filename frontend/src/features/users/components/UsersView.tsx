"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, KeyRound, Plus, Search, Unlock, UserCog } from "lucide-react";
import { toast } from "sonner";
import {
  useCreateUser,
  useResetUserPassword,
  useUnlockUser,
  useUsers,
} from "@/features/users/hooks/useUsers";
import { useFloors } from "@/features/floors/hooks/useFloors";
import type { ManagedUser } from "@/features/users/types/user.types";
import type { CreateUserFormValues } from "@/features/users/schemas/user.schemas";
import { ALL_USER_ROLES, ROLE_LABELS, type UserRole } from "@/constants/roles";
import type { UserStatus } from "@/types/auth";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";
import { CreateUserForm } from "@/features/users/components/CreateUserForm";
import { ResetUserPasswordModal } from "@/features/users/components/ResetUserPasswordModal";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Select } from "@/components/shared/Select";
import { Modal } from "@/components/shared/Modal";
import { Button } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/formatters";
import { extractApiError } from "@/services/api/error";

const ROLE_FILTER_OPTIONS = [
  { value: "", label: "All Roles" },
  ...ALL_USER_ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] })),
];

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "LOCKED", label: "Locked" },
];

export function UsersView() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "">("");
  const [createOpen, setCreateOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null);

  const { data: floors = [] } = useFloors();
  const {
    data: users = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useUsers({
    search,
    role: roleFilter,
    status: statusFilter,
  });

  const createMutation = useCreateUser();
  const resetPasswordMutation = useResetUserPassword();
  const unlockMutation = useUnlockUser();

  const handleCreate = async (
    values: CreateUserFormValues & { allowed_floor_ids: string[] }
  ) => {
    await createMutation.mutateAsync({
      username: values.username.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
      role: values.role,
      allowed_floor_ids: values.allowed_floor_ids,
    });
    toast.success("User account created successfully.");
    setCreateOpen(false);
  };

  const handleUnlock = async (user: ManagedUser) => {
    try {
      await unlockMutation.mutateAsync(user.id);
      toast.success(`Account unlocked for ${user.username}.`);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to unlock account.").message);
    }
  };

  const columns: DataTableColumn<ManagedUser>[] = [
    {
      key: "user",
      header: "Account",
      render: (u) => (
        <div>
          <p className="font-semibold text-[#111827]">{u.username}</p>
          <p className="text-[12px] text-[#5B6670]">{u.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (u) => <StatusBadge value={u.role} label={ROLE_LABELS[u.role]} />,
    },
    {
      key: "status",
      header: "Status",
      render: (u) => <StatusBadge value={u.status} />,
    },
    {
      key: "staff",
      header: "Linked Staff",
      render: (u) =>
        u.staff ? (
          <div>
            <p className="font-medium text-[#111827]">
              {u.staff.first_name} {u.staff.last_name}
            </p>
            <p className="text-[11.5px] text-[#6B7280]">{u.staff.designation}</p>
          </div>
        ) : (
          <span className="text-[#9CA3AF]">Not linked</span>
        ),
    },
    {
      key: "floors",
      header: "Floors",
      render: (u) => (
        <span className="font-medium tabular-nums text-[#374151]">
          {u.allowed_floor_ids.length} assigned
        </span>
      ),
    },
    {
      key: "last_login",
      header: "Last Sign In",
      render: (u) => (
        <span className="whitespace-nowrap text-[12px] text-[#5B6670]">
          {formatDateTime(u.last_login_at)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      render: (u) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          {u.status === "LOCKED" && (
            <button
              type="button"
              onClick={() => void handleUnlock(u)}
              title="Unlock account"
              aria-label={`Unlock ${u.username}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#C4E3DC] bg-[#EEF9F6] text-[#0F6E56] transition-colors hover:bg-[#DEF3EC]"
            >
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setResetTarget(u)}
            title="Reset password"
            aria-label={`Reset password for ${u.username}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#E6E7E4] bg-white text-[#374151] transition-colors hover:bg-[#F4F4F2]"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <Link
            href={SUPER_ADMIN_ROUTES.userDetail(u.id)}
            aria-label={`Manage ${u.username}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#D2E6E4] bg-[#EBF5F4] text-[#0F5E5B] transition-colors hover:bg-[#DCECEB]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="User Management"
        description="Manage login accounts, access roles, account status, floor permissions, and password resets."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create User Account
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-[10px] border border-[#E6E7E4] bg-white p-4 shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:grid-cols-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username or email..."
            className="h-[40px] w-full rounded-[8px] border border-[#D1D5DB] bg-white pl-9 pr-3 text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F5E5B] focus:outline-none focus:ring-3 focus:ring-[#0F5E5B]/15"
          />
        </div>
        <Select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as UserRole | "")}
          options={ROLE_FILTER_OPTIONS}
        />
        <Select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as UserStatus | "")}
          options={STATUS_FILTER_OPTIONS}
        />
      </div>

      {isError ? (
        <ErrorState
          message={extractApiError(error, "Unable to fetch user accounts.").message}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={users}
          getRowKey={(row) => row.id}
          isLoading={isLoading}
          emptyState={
            <EmptyState
              icon={UserCog}
              title="No user accounts found"
              description="Adjust your search or filters, or create a new user account."
            />
          }
        />
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create User Account"
        description="Provision login credentials, role access, and assigned floors."
        size="lg"
      >
        <CreateUserForm
          floors={floors}
          onSubmitValues={handleCreate}
          onCancel={() => setCreateOpen(false)}
        />
      </Modal>

      <ResetUserPasswordModal
        open={Boolean(resetTarget)}
        username={resetTarget?.username ?? ""}
        onClose={() => setResetTarget(null)}
        onReset={async (newPassword) => {
          if (!resetTarget) return;
          await resetPasswordMutation.mutateAsync({ id: resetTarget.id, newPassword });
          toast.success(`Password reset for ${resetTarget.username}.`);
        }}
      />
    </div>
  );
}
