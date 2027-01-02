"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  floorFormSchema,
  type FloorFormValues,
} from "@/features/floors/schemas/floor.schemas";
import type { Floor } from "@/features/floors/types/floor.types";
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
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FloorFormValues>({
    resolver: zodResolver(floorFormSchema),
    defaultValues: {
      floor_number:
        initialData?.floor_number !== undefined ? String(initialData.floor_number) : "",
      floor_name: initialData?.floor_name ?? "",
      status: initialData?.status ?? "ACTIVE",
    },
  });

  const onSubmit = async (values: FloorFormValues) => {
    setServerError(null);
    try {
      await onSubmitValues(values);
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
