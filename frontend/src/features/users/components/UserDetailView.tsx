"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound, ShieldAlert, Unlock } from "lucide-react";
import { toast } from "sonner";
import {
  useResetUserPassword,
  useUnlockUser,
  useUpdateUserFloors,
  useUpdateUserRole,
  useUpdateUserStatus,
  useUser,
} from "@/features/users/hooks/useUsers";
import { useFloors } from "@/features/floors/hooks/useFloors";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ALL_USER_ROLES, ROLE_LABELS, type UserRole } from "@/constants/roles";
import type { UserStatus } from "@/types/auth";
import type { ManagedUser } from "@/features/users/types/user.types";
import type { Floor } from "@/features/floors/types/floor.types";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";
import { ResetUserPasswordModal } from "@/features/users/components/ResetUserPasswordModal";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Select } from "@/components/shared/Select";
import { ErrorState } from "@/components/shared/FeedbackStates";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { formatDateTime } from "@/lib/formatters";
import { extractApiError } from "@/services/api/error";

const ROLE_OPTIONS = ALL_USER_ROLES.map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "LOCKED", label: "Locked" },
];

function UserAccessControls({
  user,
  floors,
  isCurrentUser,
}: {
  user: ManagedUser;
  floors: Floor[];
  isCurrentUser: boolean;
}) {
  const [roleValue, setRoleValue] = useState<UserRole>(user.role);
  const [statusValue, setStatusValue] = useState<UserStatus>(user.status);
  const [floorIds, setFloorIds] = useState<string[]>(user.allowed_floor_ids);
  const [resetOpen, setResetOpen] = useState(false);

  const updateRole = useUpdateUserRole();
  const updateStatus = useUpdateUserStatus();
  const updateFloors = useUpdateUserFloors();
  const resetPassword = useResetUserPassword();
  const unlock = useUnlockUser();

  const toggleFloor = (floorId: string) => {
    setFloorIds((prev) =>
      prev.includes(floorId)
        ? prev.filter((item) => item !== floorId)
        : [...prev, floorId]
    );
  };

  const handleSaveRole = async () => {
    try {
      await updateRole.mutateAsync({ id: user.id, role: roleValue });
      toast.success("User role updated successfully.");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to update role.").message);
    }
  };

  const handleSaveStatus = async () => {
    try {
      await updateStatus.mutateAsync({ id: user.id, status: statusValue });
      toast.success("Account status updated successfully.");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to update account status.").message);
    }
  };

  const handleSaveFloors = async () => {
    try {
      await updateFloors.mutateAsync({ id: user.id, allowed_floor_ids: floorIds });
      toast.success("Assigned floors updated successfully.");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to update assigned floors.").message);
    }
  };

  const handleUnlock = async () => {
    try {
      await unlock.mutateAsync(user.id);
      toast.success("Account unlocked successfully.");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to unlock account.").message);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="flex flex-col gap-5 lg:col-span-2">
        <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
            Account Information
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                Username
              </p>
              <p className="mt-1 text-[13.5px] font-semibold text-[#111827]">
                {user.username}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                Email Address
              </p>
              <p className="mt-1 text-[13.5px] font-medium text-[#111827]">
                {user.email}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                Role
              </p>
              <div className="mt-1">
                <StatusBadge value={user.role} label={ROLE_LABELS[user.role]} />
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                Account Status
              </p>
              <div className="mt-1">
                <StatusBadge value={user.status} />
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                Failed Login Attempts
              </p>
              <p className="mt-1 text-[13.5px] font-medium tabular-nums text-[#111827]">
                {user.failed_attempts ?? 0}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                Last Sign In
              </p>
              <p className="mt-1 text-[13.5px] text-[#374151]">
                {formatDateTime(user.last_login_at)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                Linked Staff Member
              </p>
              {user.staff ? (
                <Link
                  href={SUPER_ADMIN_ROUTES.staffDetail(user.staff.id)}
                  className="mt-1 inline-block text-[13.5px] font-medium text-[#0F5E5B] hover:underline"
                >
                  {user.staff.first_name} {user.staff.last_name} ·{" "}
                  {user.staff.designation}
                </Link>
              ) : (
                <p className="mt-1 text-[13.5px] text-[#6B7280]">Not linked</p>
              )}
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                Created On
              </p>
              <p className="mt-1 text-[13.5px] text-[#374151]">
                {formatDateTime(user.created_at)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
                Assigned Floors
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#5B6670]">
                Select which hospital floors this account is permitted to access.
              </p>
            </div>
            <Button
              onClick={handleSaveFloors}
              isLoading={updateFloors.isPending}
              className="h-[36px] px-4 text-[12px]"
            >
              Save Floors
            </Button>
          </div>

          {floors.length === 0 ? (
            <p className="mt-4 text-[12.5px] text-[#6B7280]">
              No hospital floors have been created yet.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {floors.map((floor) => {
                const checked = floorIds.includes(floor.id);
                return (
                  <label
                    key={floor.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[8px] border border-[#E6E7E4] px-3 py-2.5 text-[12.5px] text-[#111827] hover:bg-[#FAFBF9]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFloor(floor.id)}
                      className="h-4 w-4 rounded border-[#D1D5DB] text-[#0F5E5B]"
                    />
                    <span className="truncate">
                      Floor {floor.floor_number} — {floor.floor_name}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
            Role Assignment
          </h2>
          <div className="mt-3 flex flex-col gap-3">
            <Select
              id="detail-user-role"
              label="Access Role"
              value={roleValue}
              onChange={(e) => setRoleValue(e.target.value as UserRole)}
              options={ROLE_OPTIONS}
            />
            <Button
              onClick={handleSaveRole}
              isLoading={updateRole.isPending}
              disabled={roleValue === user.role}
              fullWidth
            >
              Update Role
            </Button>
          </div>
        </div>

        <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
            Account Status
          </h2>
          {isCurrentUser && (
            <Alert variant="info" className="mt-3">
              You cannot deactivate or lock your own administrator account.
            </Alert>
          )}
          <div className="mt-3 flex flex-col gap-3">
            <Select
              id="detail-user-status"
              label="Status"
              value={statusValue}
              onChange={(e) => setStatusValue(e.target.value as UserStatus)}
              options={STATUS_OPTIONS}
              disabled={isCurrentUser}
            />
            <Button
              onClick={handleSaveStatus}
              isLoading={updateStatus.isPending}
              disabled={isCurrentUser || statusValue === user.status}
              fullWidth
            >
              Update Status
            </Button>
          </div>
        </div>

        <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <h2 className="flex items-center gap-2 font-heading text-[16px] font-semibold text-[#111827]">
            <ShieldAlert className="h-4 w-4 text-[#0F5E5B]" aria-hidden="true" />
            Security Actions
          </h2>
          <div className="mt-4 flex flex-col gap-2.5">
            {user.status === "LOCKED" && (
              <Button
                variant="outlineTeal"
                fullWidth
                onClick={() => void handleUnlock()}
                isLoading={unlock.isPending}
              >
                <Unlock className="h-4 w-4" aria-hidden="true" />
                Unlock Account
              </Button>
            )}
            <Button variant="secondary" fullWidth onClick={() => setResetOpen(true)}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Reset Password
            </Button>
          </div>
        </div>
      </div>

      <ResetUserPasswordModal
        open={resetOpen}
        username={user.username}
        onClose={() => setResetOpen(false)}
        onReset={async (newPassword) => {
          await resetPassword.mutateAsync({ id: user.id, newPassword });
          toast.success(`Password reset for ${user.username}.`);
        }}
      />
    </div>
  );
}

export function UserDetailView({ userId }: { userId: string }) {
  const { user: currentUser } = useAuth();
  const { data: user, isLoading, isError, error, refetch } = useUser(userId);
  const { data: floors = [] } = useFloors();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded bg-[#E6E7E4]" />
        <div className="h-64 animate-pulse rounded-[10px] border border-[#E6E7E4] bg-white" />
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div>
        <PageHeader
          title="User Details"
          backHref={SUPER_ADMIN_ROUTES.USERS}
          backLabel="Back to User Management"
        />
        <ErrorState
          message={extractApiError(error, "User account could not be loaded.").message}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={user.username}
        description={`Manage access role, status, assigned floors, and security controls for ${user.email}.`}
        backHref={SUPER_ADMIN_ROUTES.USERS}
        backLabel="Back to User Management"
      />
      <UserAccessControls
        key={`${user.id}-${user.updated_at ?? ""}-${user.status}-${user.role}-${user.allowed_floor_ids.join(",")}`}
        user={user}
        floors={floors}
        isCurrentUser={currentUser?.id === user.id}
      />
    </div>
  );
}
