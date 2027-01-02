"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  resetUserPasswordSchema,
  type ResetUserPasswordFormValues,
} from "@/features/users/schemas/user.schemas";
import { Modal } from "@/components/shared/Modal";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { extractApiError } from "@/services/api/error";

interface ResetUserPasswordModalProps {
  open: boolean;
  username: string;
  onClose: () => void;
  onReset: (newPassword: string) => Promise<void>;
}

export function ResetUserPasswordModal({
  open,
  username,
  onClose,
  onReset,
}: ResetUserPasswordModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ResetUserPasswordFormValues>({
    resolver: zodResolver(resetUserPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const handleClose = () => {
    reset();
    setServerError(null);
    onClose();
  };

  const onSubmit = async (values: ResetUserPasswordFormValues) => {
    setServerError(null);
    try {
      await onReset(values.newPassword);
      reset();
      onClose();
    } catch (error) {
      setServerError(extractApiError(error, "Unable to reset password.").message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Reset User Password"
      description={`Set a temporary password for ${username}. Existing sessions will be signed out and any account lock will be cleared.`}
      size="sm"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {serverError && <Alert variant="error">{serverError}</Alert>}

        <PasswordInput
          id="admin-reset-new-password"
          label="New Password"
          placeholder="Minimum 6 characters"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />
        <PasswordInput
          id="admin-reset-confirm-password"
          label="Confirm Password"
          placeholder="Re-enter new password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Reset Password
          </Button>
        </div>
      </form>
    </Modal>
  );
}
