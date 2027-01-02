"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, UserX } from "lucide-react";
import { toast } from "sonner";
import {
  useStaffDetail,
  useTerminateStaff,
  useUpdateStaff,
} from "@/features/staff/hooks/useStaff";
import { useDepartments } from "@/features/departments/hooks/useDepartments";
import {
  SALARY_TYPES,
  STAFF_GENDERS,
  STAFF_SHIFTS,
  buildEditStaffSchema,
  type EditStaffFormValues,
} from "@/features/staff/schemas/staff.schemas";
import type { StaffDetail, UpdateStaffPayload } from "@/features/staff/types/staff.types";
import type { Department } from "@/features/departments/types/department.types";
import { ROLE_LABELS } from "@/constants/roles";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Modal } from "@/components/shared/Modal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Select } from "@/components/shared/Select";
import { Textarea } from "@/components/shared/Textarea";
import { ErrorState } from "@/components/shared/FeedbackStates";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import {
  formatCurrency,
  formatDate,
  humanizeEnum,
  toDateInputValue,
} from "@/lib/formatters";
import { extractApiError } from "@/services/api/error";

const GENDER_OPTIONS = STAFF_GENDERS.map((g) => ({ value: g, label: humanizeEnum(g) }));
const SHIFT_OPTIONS = STAFF_SHIFTS.map((s) => ({ value: s, label: humanizeEnum(s) }));
const SALARY_OPTIONS = SALARY_TYPES.map((s) => ({ value: s, label: humanizeEnum(s) }));

function EditStaffForm({
  staff,
  departments,
  onSave,
  onCancel,
}: {
  staff: StaffDetail;
  departments: Department[];
  onSave: (payload: UpdateStaffPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const deptOptions = departments.map((d) => ({
    value: d.id,
    label: `${d.department_name} (${d.department_code})`,
  }));

  const isDoctor = staff.is_doctor || staff.users?.role === "DOCTOR";
  const schema = useMemo(() => buildEditStaffSchema(isDoctor), [isDoctor]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EditStaffFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      department_id: staff.department_id,
      first_name: staff.first_name,
      last_name: staff.last_name,
      date_of_birth: toDateInputValue(staff.date_of_birth),
      gender: staff.gender ?? "MALE",
      phone: staff.phone ?? "",
      emergency_contact: staff.emergency_contact ?? "",
      address: staff.address ?? "",
      aadhaar_pan_no: "",
      qualification: staff.qualification ?? "",
      designation: staff.designation,
      joining_date: toDateInputValue(staff.joining_date),
      shift_time: staff.shift_time ?? "MORNING",
      medical_reg_no: staff.medical_reg_no ?? "",
      specialization: staff.specialization ?? "",
      consultation_fee: staff.consultation_fee ?? "",
      opd_room: staff.opd_room ?? "",
      salary_type: staff.salary_type ?? "FIXED_MONTHLY",
      base_salary: staff.base_salary ?? "0",
      consultation_share: staff.consultation_share ?? "0",
      bank_account_no: "",
      bank_ifsc: "",
    },
  });

  const onSubmit = async (values: EditStaffFormValues) => {
    setServerError(null);
    const payload: UpdateStaffPayload = {
      department_id: values.department_id,
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
      date_of_birth: values.date_of_birth,
      gender: values.gender,
      phone: values.phone.trim(),
      emergency_contact: values.emergency_contact?.trim() || null,
      address: values.address.trim(),
      qualification: values.qualification?.trim() || null,
      designation: values.designation.trim(),
      joining_date: values.joining_date,
      shift_time: values.shift_time,
      salary_type: values.salary_type,
      base_salary: Number(values.base_salary),
      ...(values.aadhaar_pan_no?.trim()
        ? { aadhaar_pan_no: values.aadhaar_pan_no.trim() }
        : {}),
      ...(values.bank_account_no?.trim()
        ? { bank_account_no: values.bank_account_no.trim() }
        : {}),
      ...(values.bank_ifsc?.trim()
        ? { bank_ifsc: values.bank_ifsc.trim().toUpperCase() }
        : {}),
      ...(isDoctor
        ? {
            medical_reg_no: values.medical_reg_no?.trim(),
            specialization: values.specialization?.trim(),
            consultation_fee: values.consultation_fee?.trim()
              ? Number(values.consultation_fee)
              : null,
            opd_room: values.opd_room?.trim() || null,
            consultation_share: values.consultation_share?.trim()
              ? Number(values.consultation_share)
              : 0,
          }
        : {}),
    };
    try {
      await onSave(payload);
    } catch (err) {
      setServerError(extractApiError(err, "Unable to update staff profile.").message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {serverError && <Alert variant="error">{serverError}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="edit_first_name"
          label="First Name"
          error={errors.first_name?.message}
          {...register("first_name")}
        />
        <Input
          id="edit_last_name"
          label="Last Name"
          error={errors.last_name?.message}
          {...register("last_name")}
        />
        <Select
          id="edit_department_id"
          label="Department"
          options={deptOptions}
          error={errors.department_id?.message}
          {...register("department_id")}
        />
        <Input
          id="edit_designation"
          label="Designation"
          error={errors.designation?.message}
          {...register("designation")}
        />
        <Input
          id="edit_qualification"
          label="Qualification"
          error={errors.qualification?.message}
          {...register("qualification")}
        />
        <Select
          id="edit_shift_time"
          label="Shift Time"
          options={SHIFT_OPTIONS}
          error={errors.shift_time?.message}
          {...register("shift_time")}
        />
        <Input
          id="edit_dob"
          type="date"
          label="Date of Birth"
          error={errors.date_of_birth?.message}
          {...register("date_of_birth")}
        />
        <Select
          id="edit_gender"
          label="Gender"
          options={GENDER_OPTIONS}
          error={errors.gender?.message}
          {...register("gender")}
        />
        <Input
          id="edit_phone"
          label="Phone Number"
          error={errors.phone?.message}
          {...register("phone")}
        />
        <Input
          id="edit_emergency"
          label="Emergency Contact"
          error={errors.emergency_contact?.message}
          {...register("emergency_contact")}
        />
        <Input
          id="edit_joining_date"
          type="date"
          label="Joining Date"
          error={errors.joining_date?.message}
          {...register("joining_date")}
        />
        <Select
          id="edit_salary_type"
          label="Salary Type"
          options={SALARY_OPTIONS}
          error={errors.salary_type?.message}
          {...register("salary_type")}
        />
        <Input
          id="edit_base_salary"
          type="number"
          step="0.01"
          min="0"
          label="Base Salary (₹)"
          error={errors.base_salary?.message}
          {...register("base_salary")}
        />
        {isDoctor && (
          <>
            <Input
              id="edit_medical_reg_no"
              label="Medical Reg. No. *"
              error={errors.medical_reg_no?.message}
              {...register("medical_reg_no")}
            />
            <Input
              id="edit_specialization"
              label="Specialization *"
              error={errors.specialization?.message}
              {...register("specialization")}
            />
            <Input
              id="edit_consultation_fee"
              type="number"
              step="0.01"
              min="0"
              label="Consultation Fee (₹)"
              error={errors.consultation_fee?.message}
              {...register("consultation_fee")}
            />
            <Input
              id="edit_opd_room"
              label="OPD Room"
              error={errors.opd_room?.message}
              {...register("opd_room")}
            />
            <Input
              id="edit_consultation_share"
              type="number"
              step="0.01"
              min="0"
              max="100"
              label="Consultation Share (%)"
              error={errors.consultation_share?.message}
              {...register("consultation_share")}
            />
          </>
        )}
      </div>
      <Textarea
        id="edit_address"
        label="Address"
        rows={2}
        error={errors.address?.message}
        {...register("address")}
      />
      <div className="rounded-[8px] border border-[#E6E7E4] bg-[#F7F7F5] p-4">
        <p className="text-[12px] font-semibold text-[#111827]">
          Sensitive Identity & Bank Details (Optional Update)
        </p>
        <p className="mt-0.5 text-[11px] text-[#5B6670]">
          Saved values are hidden for security. Leave any field blank to keep the existing value unchanged.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            id="edit_aadhaar_pan_no"
            label="Aadhaar / PAN Number"
            placeholder="Enter new value to update"
            error={errors.aadhaar_pan_no?.message}
            {...register("aadhaar_pan_no")}
          />
          <Input
            id="edit_bank_account_no"
            label="Bank Account Number"
            placeholder="Enter new account no."
            error={errors.bank_account_no?.message}
            {...register("bank_account_no")}
          />
          <Input
            id="edit_bank_ifsc"
            label="Bank IFSC Code"
            placeholder="e.g. HDFC0001234"
            error={errors.bank_ifsc?.message}
            {...register("bank_ifsc")}
          />
        </div>
      </div>
      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Save Changes
        </Button>
      </div>
    </form>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
        {label}
      </p>
      <div className="mt-1 text-[13.5px] font-medium text-[#111827]">{value}</div>
    </div>
  );
}

export function StaffDetailView({ staffId }: { staffId: string }) {
  const [editOpen, setEditOpen] = useState(false);
  const [terminateOpen, setTerminateOpen] = useState(false);
  const [terminateError, setTerminateError] = useState<string | null>(null);

  const { data: staff, isLoading, isError, error, refetch } = useStaffDetail(staffId);
  const { data: departments = [] } = useDepartments();
  const updateMutation = useUpdateStaff();
  const terminateMutation = useTerminateStaff();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded bg-[#E6E7E4]" />
        <div className="h-72 animate-pulse rounded-[10px] border border-[#E6E7E4] bg-white" />
      </div>
    );
  }

  if (isError || !staff) {
    return (
      <div>
        <PageHeader
          title="Staff Details"
          backHref={SUPER_ADMIN_ROUTES.STAFF}
          backLabel="Back to Staff List"
        />
        <ErrorState
          message={extractApiError(error, "Staff profile could not be loaded.").message}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const isTerminated = staff.status === "TERMINATED";

  const handleTerminate = async () => {
    setTerminateError(null);
    try {
      await terminateMutation.mutateAsync(staff.id);
      toast.success("Staff member terminated and account deactivated.");
      setTerminateOpen(false);
    } catch (err) {
      setTerminateError(extractApiError(err, "Unable to terminate staff member.").message);
    }
  };

  return (
    <div>
      <PageHeader
        title={`${staff.first_name} ${staff.last_name}`}
        description={`${staff.designation} · ${staff.employee_code}`}
        backHref={SUPER_ADMIN_ROUTES.STAFF}
        backLabel="Back to Staff List"
        actions={
          !isTerminated ? (
            <>
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Edit Profile
              </Button>
              <Button
                variant="dangerOutline"
                onClick={() => {
                  setTerminateError(null);
                  setTerminateOpen(true);
                }}
              >
                <UserX className="h-4 w-4" aria-hidden="true" />
                Terminate Staff
              </Button>
            </>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
            <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
              Employment & Personal Profile
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <InfoRow label="Employee ID" value={staff.employee_code} />
              <InfoRow
                label="Department"
                value={staff.departments?.department_name ?? "—"}
              />
              <InfoRow label="Designation" value={staff.designation} />
              <InfoRow label="Qualification" value={staff.qualification || "—"} />
              <InfoRow label="Shift Time" value={humanizeEnum(staff.shift_time)} />
              <InfoRow label="Joining Date" value={formatDate(staff.joining_date)} />
              <InfoRow label="Date of Birth" value={formatDate(staff.date_of_birth)} />
              <InfoRow label="Gender" value={humanizeEnum(staff.gender)} />
              <InfoRow label="Phone" value={staff.phone || "—"} />
              <InfoRow
                label="Emergency Contact"
                value={staff.emergency_contact || "—"}
              />
              <InfoRow label="Status" value={<StatusBadge value={staff.status} />} />
            </div>
            <div className="mt-4 border-t border-[#EFEFED] pt-4">
              <InfoRow label="Address" value={staff.address || "—"} />
            </div>
          </div>

          {staff.is_doctor && (
            <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
              <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
                Doctor Details
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <InfoRow
                  label="Medical Reg. No."
                  value={staff.medical_reg_no || "—"}
                />
                <InfoRow label="Specialization" value={staff.specialization || "—"} />
                <InfoRow
                  label="Consultation Fee"
                  value={formatCurrency(staff.consultation_fee)}
                />
                <InfoRow label="OPD Room" value={staff.opd_room || "—"} />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
            <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
              Compensation Summary
            </h2>
            <div className="mt-4 flex flex-col gap-3.5">
              <InfoRow
                label="Salary Type"
                value={humanizeEnum(staff.salary_type)}
              />
              <InfoRow
                label="Base Monthly Salary"
                value={
                  <span className="tabular-nums">
                    {formatCurrency(staff.base_salary)}
                  </span>
                }
              />
              {staff.is_doctor && (
                <InfoRow
                  label="Consultation Share"
                  value={`${staff.consultation_share ?? 0}%`}
                />
              )}
            </div>
          </div>

          <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
            <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
              Linked Account
            </h2>
            <div className="mt-4 flex flex-col gap-3.5">
              <InfoRow label="Username" value={staff.users?.username ?? "—"} />
              <InfoRow label="Email" value={staff.users?.email ?? "—"} />
              <InfoRow
                label="Access Role"
                value={
                  staff.users?.role ? (
                    <StatusBadge
                      value={staff.users.role}
                      label={
                        ROLE_LABELS[staff.users.role as keyof typeof ROLE_LABELS] ??
                        staff.users.role
                      }
                    />
                  ) : (
                    "—"
                  )
                }
              />
              <InfoRow
                label="Account Status"
                value={<StatusBadge value={staff.users?.status} />}
              />
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Staff Profile"
        description="Update employment, contact, and salary details. Role and account status are managed in User Management."
        size="xl"
      >
        <EditStaffForm
          key={staff.id}
          staff={staff}
          departments={departments}
          onSave={async (payload) => {
            await updateMutation.mutateAsync({ id: staff.id, payload });
            toast.success("Staff profile updated successfully.");
            setEditOpen(false);
          }}
          onCancel={() => setEditOpen(false)}
        />
      </Modal>

      <ConfirmDialog
        open={terminateOpen}
        onClose={() => {
          setTerminateOpen(false);
          setTerminateError(null);
        }}
        onConfirm={handleTerminate}
        title="Terminate Staff Member"
        description={
          <>
            Are you sure you want to terminate{" "}
            <span className="font-semibold text-[#111827]">
              {staff.first_name} {staff.last_name}
            </span>
            ? This sets their staff status to Terminated, deactivates their login
            account, and signs out all active sessions.
          </>
        }
        confirmLabel="Terminate Staff"
        isLoading={terminateMutation.isPending}
        error={terminateError}
      />
    </div>
  );
}
