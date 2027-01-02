"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  SALARY_TYPES,
  STAFF_GENDERS,
  STAFF_ROLES,
  STAFF_SHIFTS,
  createStaffSchema,
  type CreateStaffFormValues,
} from "@/features/staff/schemas/staff.schemas";
import type { CreateStaffPayload } from "@/features/staff/types/staff.types";
import type { Department } from "@/features/departments/types/department.types";
import { ROLE_LABELS } from "@/constants/roles";
import { humanizeEnum } from "@/lib/formatters";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Select } from "@/components/shared/Select";
import { Textarea } from "@/components/shared/Textarea";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { extractApiError } from "@/services/api/error";

const ROLE_OPTIONS = STAFF_ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }));
const GENDER_OPTIONS = STAFF_GENDERS.map((g) => ({ value: g, label: humanizeEnum(g) }));
const SHIFT_OPTIONS = STAFF_SHIFTS.map((s) => ({ value: s, label: humanizeEnum(s) }));
const SALARY_OPTIONS = SALARY_TYPES.map((s) => ({ value: s, label: humanizeEnum(s) }));

interface CreateStaffFormProps {
  departments: Department[];
  onSubmitPayload: (payload: CreateStaffPayload) => Promise<void>;
  onCancel: () => void;
}

export function CreateStaffForm({
  departments,
  onSubmitPayload,
  onCancel,
}: CreateStaffFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const departmentOptions = departments.map((d) => ({
    value: d.id,
    label: `${d.department_name} (${d.department_code})`,
  }));

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateStaffFormValues>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      role: "DOCTOR",
      department_id: "",
      first_name: "",
      last_name: "",
      date_of_birth: "",
      gender: "MALE",
      phone: "",
      emergency_contact: "",
      address: "",
      aadhaar_pan_no: "",
      qualification: "",
      designation: "",
      joining_date: new Date().toISOString().slice(0, 10),
      shift_time: "MORNING",
      medical_reg_no: "",
      specialization: "",
      consultation_fee: "",
      opd_room: "",
      salary_type: "FIXED_MONTHLY",
      base_salary: "",
      consultation_share: "0",
      bank_account_no: "",
      bank_ifsc: "",
    },
  });

  const selectedRole = useWatch({ control, name: "role" });
  const isDoctor = selectedRole === "DOCTOR";

  const onSubmit = async (values: CreateStaffFormValues) => {
    setServerError(null);
    const payload: CreateStaffPayload = {
      username: values.username.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
      role: values.role,
      department_id: values.department_id,
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
      date_of_birth: values.date_of_birth,
      gender: values.gender,
      phone: values.phone.trim(),
      address: values.address.trim(),
      designation: values.designation.trim(),
      joining_date: values.joining_date,
      shift_time: values.shift_time,
      salary_type: values.salary_type,
      base_salary: Number(values.base_salary),
      bank_account_no: values.bank_account_no.trim(),
      bank_ifsc: values.bank_ifsc.trim().toUpperCase(),
      ...(values.aadhaar_pan_no?.trim()
        ? { aadhaar_pan_no: values.aadhaar_pan_no.trim() }
        : {}),
      ...(values.emergency_contact?.trim()
        ? { emergency_contact: values.emergency_contact.trim() }
        : {}),
      ...(values.qualification?.trim()
        ? { qualification: values.qualification.trim() }
        : {}),
      ...(isDoctor
        ? {
            medical_reg_no: values.medical_reg_no?.trim(),
            specialization: values.specialization?.trim(),
            ...(values.consultation_fee?.trim()
              ? { consultation_fee: Number(values.consultation_fee) }
              : {}),
            ...(values.opd_room?.trim() ? { opd_room: values.opd_room.trim() } : {}),
            consultation_share: values.consultation_share?.trim()
              ? Number(values.consultation_share)
              : 0,
          }
        : {}),
    };

    try {
      await onSubmitPayload(payload);
    } catch (err) {
      setServerError(extractApiError(err, "Unable to register staff member.").message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <section className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
        <h2 className="font-heading text-[15px] font-semibold text-[#111827]">
          Login Account Credentials
        </h2>
        <p className="mt-0.5 text-[12px] text-[#5B6670]">
          Creates an active login account alongside the staff profile.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="staff_username"
            label="Username"
            placeholder="e.g. dr_mehta"
            error={errors.username?.message}
            {...register("username")}
          />
          <Input
            id="staff_email"
            type="email"
            label="Email Address"
            placeholder="name@hospital.com"
            error={errors.email?.message}
            {...register("email")}
          />
          <PasswordInput
            id="staff_password"
            label="Initial Password"
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register("password")}
          />
          <Select
            id="staff_role"
            label="Role"
            options={ROLE_OPTIONS}
            error={errors.role?.message}
            {...register("role")}
          />
        </div>
      </section>

      <section className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
        <h2 className="font-heading text-[15px] font-semibold text-[#111827]">
          Personal Information
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            id="first_name"
            label="First Name"
            error={errors.first_name?.message}
            {...register("first_name")}
          />
          <Input
            id="last_name"
            label="Last Name"
            error={errors.last_name?.message}
            {...register("last_name")}
          />
          <Input
            id="date_of_birth"
            type="date"
            label="Date of Birth"
            error={errors.date_of_birth?.message}
            {...register("date_of_birth")}
          />
          <Select
            id="gender"
            label="Gender"
            options={GENDER_OPTIONS}
            error={errors.gender?.message}
            {...register("gender")}
          />
          <Input
            id="phone"
            label="Phone Number"
            placeholder="e.g. 9876543210"
            error={errors.phone?.message}
            {...register("phone")}
          />
          <Input
            id="emergency_contact"
            label="Emergency Contact (Optional)"
            placeholder="e.g. 9876543211"
            error={errors.emergency_contact?.message}
            {...register("emergency_contact")}
          />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Textarea
              id="address"
              label="Address"
              rows={2}
              error={errors.address?.message}
              {...register("address")}
            />
          </div>
          <Input
            id="aadhaar_pan_no"
            label="Aadhaar / PAN Number (Optional)"
            placeholder="e.g. ABCDE1234F"
            error={errors.aadhaar_pan_no?.message}
            {...register("aadhaar_pan_no")}
          />
        </div>
      </section>

      <section className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
        <h2 className="font-heading text-[15px] font-semibold text-[#111827]">
          Employment Details
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Select
            id="department_id"
            label="Department"
            placeholder="Select department"
            options={departmentOptions}
            error={errors.department_id?.message}
            {...register("department_id")}
          />
          <Input
            id="designation"
            label="Designation"
            placeholder="e.g. Cardiologist"
            error={errors.designation?.message}
            {...register("designation")}
          />
          <Input
            id="qualification"
            label="Qualification (Optional)"
            placeholder="e.g. MBBS, MD"
            error={errors.qualification?.message}
            {...register("qualification")}
          />
          <Input
            id="joining_date"
            type="date"
            label="Joining Date"
            error={errors.joining_date?.message}
            {...register("joining_date")}
          />
          <Select
            id="shift_time"
            label="Shift Time"
            options={SHIFT_OPTIONS}
            error={errors.shift_time?.message}
            {...register("shift_time")}
          />
        </div>

        {isDoctor && (
          <div className="mt-5 border-t border-[#EFEFED] pt-5">
            <h3 className="text-[13px] font-semibold text-[#0F5E5B]">
              Doctor Profile Details
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                id="medical_reg_no"
                label="Medical Registration No."
                error={errors.medical_reg_no?.message}
                {...register("medical_reg_no")}
              />
              <Input
                id="specialization"
                label="Specialization"
                error={errors.specialization?.message}
                {...register("specialization")}
              />
              <Input
                id="consultation_fee"
                type="number"
                step="0.01"
                min="0"
                label="Consultation Fee (₹)"
                error={errors.consultation_fee?.message}
                {...register("consultation_fee")}
              />
              <Input
                id="opd_room"
                label="OPD Room"
                placeholder="e.g. Room 101"
                error={errors.opd_room?.message}
                {...register("opd_room")}
              />
            </div>
          </div>
        )}
      </section>

      <section className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
        <h2 className="font-heading text-[15px] font-semibold text-[#111827]">
          Payroll & Bank Details
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Select
            id="salary_type"
            label="Salary Type"
            options={SALARY_OPTIONS}
            error={errors.salary_type?.message}
            {...register("salary_type")}
          />
          <Input
            id="base_salary"
            type="number"
            step="0.01"
            min="0"
            label="Base Monthly Salary (₹)"
            error={errors.base_salary?.message}
            {...register("base_salary")}
          />
          {isDoctor && (
            <Input
              id="consultation_share"
              type="number"
              step="0.01"
              min="0"
              max="100"
              label="Consultation Share (%)"
              error={errors.consultation_share?.message}
              {...register("consultation_share")}
            />
          )}
          <Input
            id="bank_account_no"
            label="Bank Account Number"
            error={errors.bank_account_no?.message}
            {...register("bank_account_no")}
          />
          <Input
            id="bank_ifsc"
            label="Bank IFSC Code"
            placeholder="e.g. HDFC0001234"
            error={errors.bank_ifsc?.message}
            {...register("bank_ifsc")}
          />
        </div>
      </section>

      <div className="flex items-center justify-end gap-2.5">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Register Staff Member
        </Button>
      </div>
    </form>
  );
}
