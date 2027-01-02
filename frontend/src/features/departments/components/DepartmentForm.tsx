"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  departmentFormSchema,
  type DepartmentFormValues,
} from "@/features/departments/schemas/department.schemas";
import type { Department } from "@/features/departments/types/department.types";
import { Input } from "@/components/ui/Input";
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
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentFormSchema),
    defaultValues: {
      department_code: initialData?.department_code ?? "",
      department_name: initialData?.department_name ?? "",
      description: initialData?.description ?? "",
    },
  });

  const onSubmit = async (values: DepartmentFormValues) => {
    setServerError(null);
    try {
      await onSubmitValues({
        ...values,
        department_code: values.department_code.trim().toUpperCase(),
        department_name: values.department_name.trim(),
        description: values.description?.trim() ?? "",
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
