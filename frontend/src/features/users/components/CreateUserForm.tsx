"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createUserSchema,
  type CreateUserFormValues,
} from "@/features/users/schemas/user.schemas";
import { ALL_USER_ROLES, ROLE_LABELS } from "@/constants/roles";
import type { Floor } from "@/features/floors/types/floor.types";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Select } from "@/components/shared/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { extractApiError } from "@/services/api/error";

const ROLE_OPTIONS = ALL_USER_ROLES.map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

interface CreateUserFormProps {
  floors: Floor[];
  onSubmitValues: (
    values: CreateUserFormValues & { allowed_floor_ids: string[] }
  ) => Promise<void>;
  onCancel: () => void;
}

export function CreateUserForm({
  floors,
  onSubmitValues,
  onCancel,
}: CreateUserFormProps) {
  const [selectedFloorIds, setSelectedFloorIds] = useState<string[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      role: "RECEPTIONIST",
    },
  });

  const toggleFloor = (id: string) => {
    setSelectedFloorIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const onSubmit = async (values: CreateUserFormValues) => {
    setServerError(null);
    try {
      await onSubmitValues({
        ...values,
        allowed_floor_ids: selectedFloorIds,
      });
    } catch (error) {
      setServerError(extractApiError(error, "Unable to create user account.").message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="user_username"
          label="Username"
          placeholder="e.g. dr_sharma"
          error={errors.username?.message}
          {...register("username")}
        />
        <Input
          id="user_email"
          type="email"
          label="Email Address"
          placeholder="name@hospital.com"
          error={errors.email?.message}
          {...register("email")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <PasswordInput
          id="user_password"
          label="Initial Password"
          placeholder="Minimum 6 characters"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <Select
          id="user_role"
          label="Role"
          options={ROLE_OPTIONS}
          error={errors.role?.message}
          {...register("role")}
        />
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-[11.5px] font-semibold text-[#374151]">
          Assigned Floors <span className="font-normal text-[#6B7280]">(optional)</span>
        </p>
        {floors.length === 0 ? (
          <p className="rounded-[8px] border border-[#E6E7E4] bg-[#F7F7F5] px-3 py-2.5 text-[12px] text-[#5B6670]">
            No hospital floors available yet. Floor access can be updated later.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {floors.map((floor) => {
              const checked = selectedFloorIds.includes(floor.id);
              return (
                <label
                  key={floor.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-[8px] border border-[#E6E7E4] bg-white px-3 py-2 text-[12.5px] text-[#111827] hover:bg-[#FAFBF9]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleFloor(floor.id)}
                    className="h-4 w-4 rounded border-[#D1D5DB] text-[#0F5E5B] focus:ring-[#0F5E5B]"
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

      <div className="flex items-center justify-end gap-2.5 border-t border-[#EFEFED] pt-4">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Create User Account
        </Button>
      </div>
    </form>
  );
}
