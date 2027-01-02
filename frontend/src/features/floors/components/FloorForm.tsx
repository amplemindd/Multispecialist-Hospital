"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  floorFormSchema,
  type FloorFormValues,
} from "@/features/floors/schemas/floor.schemas";
import type { Floor } from "@/features/floors/types/floor.types";
import { useAllStaff } from "@/features/staff/hooks/useStaff";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/shared/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { extractApiError } from "@/services/api/error";

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
] as const;

interface FloorFormProps {
  initialData?: Floor | null;
  onSubmitValues: (values: FloorFormValues) => Promise<void>;
  onCancel: () => void;
}

export function FloorForm({ initialData, onSubmitValues, onCancel }: FloorFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    data: activeStaff = [],
    isLoading: isLoadingStaff,
    isError: isStaffError,
  } = useAllStaff({ status: "ACTIVE" });

  const savedManagerStaffId =
    initialData?.manager_staff_id ?? initialData?.manager_staff?.id ?? "";

  const managerOptions = useMemo(() => {
    const options = activeStaff.map((member) => ({
      value: member.id,
      label: `${member.first_name} ${member.last_name} — ${member.designation} (${member.employee_code})`,
    }));

    const currentManager = initialData?.manager_staff;
    if (currentManager && !options.some((opt) => opt.value === currentManager.id)) {
      const statusNote =
        currentManager.status && currentManager.status !== "ACTIVE"
          ? ` [${currentManager.status}]`
          : "";
      options.unshift({
        value: currentManager.id,
        label: `${currentManager.first_name} ${currentManager.last_name} — ${currentManager.designation} (${currentManager.employee_code})${statusNote}`,
      });
    } else if (
      savedManagerStaffId &&
      !options.some((opt) => opt.value === savedManagerStaffId)
    ) {
      options.unshift({
        value: savedManagerStaffId,
        label: isLoadingStaff
          ? "Currently assigned manager (loading...)"
          : "Currently assigned manager",
      });
    }

    return options;
  }, [activeStaff, initialData?.manager_staff, savedManagerStaffId, isLoadingStaff]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<FloorFormValues>({
    resolver: zodResolver(floorFormSchema),
    defaultValues: {
      floor_number:
        initialData?.floor_number !== undefined ? String(initialData.floor_number) : "",
      floor_name: initialData?.floor_name ?? "",
      status: initialData?.status ?? "ACTIVE",
      manager_staff_id: savedManagerStaffId,
    },
  });

  useEffect(() => {
    if (!dirtyFields.manager_staff_id && savedManagerStaffId) {
      setValue("manager_staff_id", savedManagerStaffId, { shouldDirty: false });
    }
  }, [managerOptions, savedManagerStaffId, dirtyFields.manager_staff_id, setValue]);

  const onSubmit = async (values: FloorFormValues) => {
    setServerError(null);
    try {
      await onSubmitValues({
        ...values,
        manager_staff_id: values.manager_staff_id?.trim() ?? "",
      });
    } catch (error) {
      setServerError(extractApiError(error, "Unable to save floor.").message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="floor_number"
          type="number"
          step="1"
          label="Floor Number"
          placeholder="e.g. 1"
          error={errors.floor_number?.message}
          {...register("floor_number")}
        />
        <Select
          id="floor_status"
          label="Status"
          options={STATUS_OPTIONS}
          error={errors.status?.message}
          {...register("status")}
        />
      </div>

      <Input
        id="floor_name"
        label="Floor Name"
        placeholder="e.g. First Floor - General & OPD"
        error={errors.floor_name?.message}
        {...register("floor_name")}
      />

      <div className="flex flex-col gap-1.5">
        <Select
          id="manager_staff_id"
          label="Floor Manager — Optional"
          placeholder={isLoadingStaff ? "Loading active staff..." : "Unassigned"}
          options={managerOptions}
          disabled={isLoadingStaff && managerOptions.length === 0}
          error={errors.manager_staff_id?.message}
          {...register("manager_staff_id")}
        />
        {isStaffError ? (
          <p className="text-[11px] font-medium text-[#B42318]">
            Unable to load active staff list. You can save other details and try again later.
          </p>
        ) : (
          <p className="text-[11px] text-[#6B7280]">
            Leave as Unassigned to clear. Floor access permissions are managed separately in User Management.
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {initialData ? "Save Changes" : "Add Floor"}
        </Button>
      </div>
    </form>
  );
}
