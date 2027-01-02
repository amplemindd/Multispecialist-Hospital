"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/context/AuthContext";
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from "@/features/auth/schemas/auth.schemas";
import { extractApiError } from "@/services/api/error";
import { AUTH_ROUTES } from "@/constants/routes";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

export function ChangePasswordForm() {
  const router = useRouter();
  const { changePassword } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const msg = await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      reset();
      setSuccessMessage(msg);
      router.replace(AUTH_ROUTES.LOGIN);
    } catch (error) {
      const parsed = extractApiError(error, "Unable to change password.");
      setErrorMessage(parsed.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-[14px]">
      {errorMessage && <Alert variant="error">{errorMessage}</Alert>}
      {successMessage && <Alert variant="success">{successMessage}</Alert>}

      <div className="grid grid-cols-1 gap-[14px] md:grid-cols-3">
        <PasswordInput
          id="change-current-password"
          autoComplete="current-password"
          label="Current Password"
          placeholder="Enter current password"
          error={errors.currentPassword?.message}
          {...register("currentPassword")}
        />
        <PasswordInput
          id="change-new-password"
          autoComplete="new-password"
          label="New Password"
          placeholder="Enter new password"
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />
        <PasswordInput
          id="change-confirm-password"
          autoComplete="new-password"
          label="Confirm New Password"
          placeholder="Re-enter new password"
          error={errors.confirmNewPassword?.message}
          {...register("confirmNewPassword")}
        />
      </div>

      <div className="flex flex-col items-start justify-between gap-3 pt-1 sm:flex-row sm:items-center">
        <p className="text-[11px] text-[#5B6670]">
          Changing your password ends all active sessions and requires signing in again.
        </p>
        <Button type="submit" isLoading={isSubmitting} className="shrink-0 px-6">
          Change Password
        </Button>
      </div>
    </form>
  );
}
