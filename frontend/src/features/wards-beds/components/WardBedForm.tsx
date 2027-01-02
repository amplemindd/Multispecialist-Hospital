"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BED_STATUSES,
  WARD_TYPES,
  wardBedFormSchema,
  type WardBedFormValues,
} from "@/features/wards-beds/schemas/wardBed.schemas";
import type { WardBed } from "@/features/wards-beds/types/wardBed.types";
import type { Floor } from "@/features/floors/types/floor.types";
import { humanizeEnum } from "@/lib/formatters";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/shared/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { extractApiError } from "@/services/api/error";

interface WardBedFormProps {
  initialData?: WardBed | null;
  floors: Floor[];
  onSubmitValues: (values: WardBedFormValues) => Promise<void>;
  onCancel: () => void;
}

const WARD_TYPE_OPTIONS = WARD_TYPES.map((t) => ({ value: t, label: humanizeEnum(t) }));
const BED_STATUS_OPTIONS = BED_STATUSES.map((s) => ({
  value: s,
  label: humanizeEnum(s),
}));

export function WardBedForm({
  initialData,
  floors,
  onSubmitValues,
  onCancel,
}: WardBedFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const floorOptions = floors.map((f) => ({
    value: f.id,
    label: `Floor ${f.floor_number} — ${f.floor_name}`,
  }));

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WardBedFormValues>({
    resolver: zodResolver(wardBedFormSchema),
    defaultValues: {
      floor_id: initialData?.floor_id ?? "",
      ward_code: initialData?.ward_code ?? "",
      ward_name: initialData?.ward_name ?? "",
      ward_type: initialData?.ward_type ?? "GENERAL",
      bed_number: initialData?.bed_number ?? "",
      charge_per_day: initialData?.charge_per_day ?? "",
      status: initialData?.status ?? "AVAILABLE",
    },
  });

  const onSubmit = async (values: WardBedFormValues) => {
    setServerError(null);
    try {
      await onSubmitValues(values);
    } catch (error) {
      setServerError(extractApiError(error, "Unable to save bed details.").message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <Select
        id="bed_floor_id"
        label="Floor"
        placeholder="Select floor"
        options={floorOptions}
        error={errors.floor_id?.message}
        {...register("floor_id")}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="ward_code"
          label="Ward Code"
          placeholder="e.g. GEN-1"
          error={errors.ward_code?.message}
          {...register("ward_code")}
        />
        <Input
          id="ward_name"
          label="Ward Name"
          placeholder="e.g. General Ward A"
          error={errors.ward_name?.message}
          {...register("ward_name")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          id="ward_type"
          label="Ward Type"
          options={WARD_TYPE_OPTIONS}
          error={errors.ward_type?.message}
          {...register("ward_type")}
        />
        <Input
          id="bed_number"
          label="Bed Number"
          placeholder="e.g. G-101"
          error={errors.bed_number?.message}
          {...register("bed_number")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="charge_per_day"
          type="number"
          step="0.01"
          min="0"
          label="Charge Per Day (₹)"
          placeholder="e.g. 1500"
          error={errors.charge_per_day?.message}
          {...register("charge_per_day")}
        />
        <Select
          id="bed_status"
          label="Bed Status"
          options={BED_STATUS_OPTIONS}
          error={errors.status?.message}
          {...register("status")}
        />
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {initialData ? "Save Changes" : "Add Ward / Bed"}
        </Button>
      </div>
    </form>
  );
}
