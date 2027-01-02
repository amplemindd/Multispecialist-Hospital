"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  departmentFormSchema,
  type DepartmentFormValues,
} from "@/features/departments/schemas/department.schemas";
import type { Department } from "@/features/departments/types/department.types";
import { useAllStaff } from "@/features/staff/hooks/useStaff";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/shared/Select";
import { Textarea } from "@/components/shared/Textarea";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { extractApiError } from "@/services/api/error";

interface DepartmentFormProps {
  initialData?: Department | null;
  onSubmitValues: (values: DepartmentFormValues) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}

export function DepartmentForm({
  initialData,
  onSubmitValues,
  onCancel,
  submitLabel,
}: DepartmentFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    data: activeStaff = [],
    isLoading: isLoadingStaff,
    isError: isStaffError,
  } = useAllStaff({ status: "ACTIVE" });

  const savedHeadStaffId =
    initialData?.head_staff_id ?? initialData?.head_staff?.id ?? "";

  const hodOptions = useMemo(() => {
    const options = activeStaff.map((member) => ({
      value: member.id,
      label: `${member.first_name} ${member.last_name} — ${member.designation} (${member.employee_code})`,
    }));

    const currentHod = initialData?.head_staff;
    if (currentHod && !options.some((opt) => opt.value === currentHod.id)) {
      const statusNote =
        currentHod.status && currentHod.status !== "ACTIVE"
          ? ` [${currentHod.status}]`
          : "";
      options.unshift({
        value: currentHod.id,
        label: `${currentHod.first_name} ${currentHod.last_name} — ${currentHod.designation} (${currentHod.employee_code})${statusNote}`,
      });
    } else if (
      savedHeadStaffId &&
      !options.some((opt) => opt.value === savedHeadStaffId)
    ) {
      options.unshift({
        value: savedHeadStaffId,
        label: isLoadingStaff
          ? "Currently assigned HOD (loading...)"
          : "Currently assigned HOD",
      });
    }

    return options;
  }, [activeStaff, initialData?.head_staff, savedHeadStaffId, isLoadingStaff]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentFormSchema),
    defaultValues: {
      department_code: initialData?.department_code ?? "",
      department_name: initialData?.department_name ?? "",
      description: initialData?.description ?? "",
      head_staff_id: savedHeadStaffId,
    },
  });

  useEffect(() => {
    if (!dirtyFields.head_staff_id && savedHeadStaffId) {
      setValue("head_staff_id", savedHeadStaffId, { shouldDirty: false });
    }
  }, [hodOptions, savedHeadStaffId, dirtyFields.head_staff_id, setValue]);

  const onSubmit = async (values: DepartmentFormValues) => {
    setServerError(null);
    try {
      await onSubmitValues({
        ...values,
        department_code: values.department_code.trim().toUpperCase(),
        department_name: values.department_name.trim(),
        description: values.description?.trim() ?? "",
        head_staff_id: values.head_staff_id?.trim() ?? "",
      });
    } catch (error) {
      setServerError(extractApiError(error, "Unable to save department.").message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="department_code"
          label="Department Code"
          placeholder="e.g. CARD"
          error={errors.department_code?.message}
          {...register("department_code")}
        />
        <Input
          id="department_name"
          label="Department Name"
          placeholder="e.g. Cardiology"
          error={errors.department_name?.message}
          {...register("department_name")}
        />
      </div>

      <Textarea
        id="description"
        label="Description"
        placeholder="Brief overview of services handled by this department"
        rows={3}
        error={errors.description?.message}
        {...register("description")}
      />

      <div className="flex flex-col gap-1.5">
        <Select
          id="head_staff_id"
          label="Head of Department (HOD) — Optional"
          placeholder={isLoadingStaff ? "Loading active staff..." : "Unassigned"}
          options={hodOptions}
          disabled={isLoadingStaff && hodOptions.length === 0}
          error={errors.head_staff_id?.message}
          {...register("head_staff_id")}
        />
        {isStaffError ? (
          <p className="text-[11px] font-medium text-[#B42318]">
            Unable to load active staff list. You can save other details and try again later.
          </p>
        ) : (
          <p className="text-[11px] text-[#6B7280]">
            Only active staff members can be assigned as HOD. Leave as Unassigned to clear.
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel ?? (initialData ? "Save Changes" : "Create Department")}
        </Button>
      </div>
    </form>
  );
}
