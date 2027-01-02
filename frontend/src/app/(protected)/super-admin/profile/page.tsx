"use client";

import { Camera } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ChangePasswordForm } from "@/features/auth/components/ChangePasswordForm";
import { useDepartments } from "@/features/departments/hooks/useDepartments";
import { useFloors } from "@/features/floors/hooks/useFloors";
import { ROLE_LABELS } from "@/constants/roles";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { getInitials } from "@/lib/formatters";

function ProfileField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
        {label}
      </p>
      <div className="mt-1 text-[13.5px] font-medium text-[#111827]">{value}</div>
    </div>
  );
}

export default function SuperAdminProfilePage() {
  const { user } = useAuth();
  const { data: departments = [] } = useDepartments();
  const { data: floors = [] } = useFloors();

  if (!user) return null;

  const fullName = user.staff?.first_name
    ? `${user.staff.first_name} ${user.staff.last_name ?? ""}`.trim()
    : user.username;

  const departmentName = user.staff?.department_id
    ? departments.find((d) => d.id === user.staff?.department_id)?.department_name ?? "—"
    : "Administration";

  const assignedFloorNames =
    user.allowed_floor_ids.length === 0
      ? "All floors (unrestricted)"
      : user.allowed_floor_ids
          .map((id) => {
            const match = floors.find((f) => f.id === id);
            return match ? `Floor ${match.floor_number} (${match.floor_name})` : id;
          })
          .join(", ");

  return (
    <div>
      <PageHeader
        title="My Profile & Settings"
        description="View your account details and update your sign-in password."
      />

      <div className="flex flex-col gap-5">
        <section className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <div className="flex flex-col gap-5 border-b border-[#EFEFED] pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#0F5E5B] font-heading text-[20px] font-semibold text-white">
                {getInitials(fullName)}
              </div>
              <div>
                <h2 className="font-heading text-[18px] font-semibold text-[#111827]">
                  {fullName}
                </h2>
                <p className="text-[13px] text-[#5B6670]">{user.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge value={user.role} label={ROLE_LABELS[user.role]} />
                  <StatusBadge value={user.status} />
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled
              title="Profile photo upload is not currently available."
              className="inline-flex h-[36px] shrink-0 cursor-not-allowed items-center gap-2 rounded-[8px] border border-[#E6E7E4] bg-[#F7F7F5] px-3.5 text-[12px] font-semibold text-[#6B7280]"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              Change Photo
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <ProfileField label="Full Name" value={fullName} />
            <ProfileField label="Username" value={user.username} />
            <ProfileField
              label="Employee ID"
              value={user.staff?.employee_code || "Not assigned"}
            />
            <ProfileField label="Email Address" value={user.email} />
            <ProfileField
              label="Contact Number"
              value={user.staff?.phone || "Not provided"}
            />
            <ProfileField label="Role" value={ROLE_LABELS[user.role]} />
            <ProfileField label="Department" value={departmentName} />
            <ProfileField
              label="Account Status"
              value={<StatusBadge value={user.status} />}
            />
            <ProfileField label="Assigned Floors" value={assignedFloorNames} />
          </div>
        </section>

        <section className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
            Change Account Password
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#5B6670]">
            Keep your administrator account secure with a strong password.
          </p>
          <div className="mt-5">
            <ChangePasswordForm />
          </div>
        </section>
      </div>
    </div>
  );
}
