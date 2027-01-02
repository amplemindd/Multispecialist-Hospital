"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/features/auth/schemas/auth.schemas";
import { authApi } from "@/features/auth/api/auth.api";
import { extractApiError } from "@/services/api/error";
import { tokenStorage } from "@/services/api/tokenStorage";
import { AUTH_ROUTES } from "@/constants/routes";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

const emptySubscribe = () => () => {};

export function ResetPasswordForm() {
  const router = useRouter();
  const hasTokenInStorage = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(tokenStorage.getPendingResetToken()),
    () => true
  );
  const [missingTokenOverride, setMissingTokenOverride] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  const hasResetSession = hasTokenInStorage && !missingTokenOverride;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setErrorMessage(null);

    const token = tokenStorage.getPendingResetToken();
    if (!token) {
      setMissingTokenOverride(true);
      setErrorMessage(
        "Your password reset session is missing or expired. Please start again from Forgot Password."
      );
      return;
    }

    try {
      await authApi.resetPassword({
        token,
        newPassword: values.newPassword,
      });
      tokenStorage.clearPendingResetToken();
      tokenStorage.clearTokens();
      setIsSuccess(true);
    } catch (error) {
      const parsed = extractApiError(
        error,
        "Unable to reset password. Your reset session may have expired."
      );
      setErrorMessage(parsed.message);
    }
  };

  return (
    <div className="w-full max-w-[440px] rounded-[12px] border border-[#E6E7E4] bg-white px-[32px] pb-[32px] pt-[34px] shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:px-[38px]">
      <div className="flex flex-col gap-[16px]">
        <Link
          href={AUTH_ROUTES.FORGOT_PASSWORD}
          className="w-fit text-[12px] font-semibold text-[#0F5E5B] hover:underline"
        >
          ← Back to Forgot Password
        </Link>

        <div className="flex flex-col gap-[7px]">
          <span className="inline-flex w-fit items-center rounded-full border border-[#D2E6E4] bg-[#EBF5F4] px-[10px] py-[4px] text-[10.5px] font-semibold text-[#0F5E5B]">
            Step 2 of 2 &nbsp;·&nbsp; Set New Password
          </span>
          <h2 className="font-heading text-[24px] font-bold leading-tight tracking-[-0.02em] text-[#111827]">
            Reset Password
          </h2>
          <p className="text-[13px] leading-[19px] text-[#5B6670]">
            Create a strong new password for your hospital account.
          </p>
        </div>

        {!isSuccess ? (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-[16px]">
            {!hasResetSession && !errorMessage && (
              <Alert variant="error">
                Please enter your registered email on the{" "}
                <Link href={AUTH_ROUTES.FORGOT_PASSWORD} className="font-semibold underline">
                  Forgot Password
                </Link>{" "}
                page first to begin a reset session.
              </Alert>
            )}

            {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

            <PasswordInput
              id="reset-new-password"
              autoComplete="new-password"
              label="New Password"
              placeholder="Enter new password"
              error={errors.newPassword?.message}
              {...register("newPassword")}
            />

            <PasswordInput
              id="reset-confirm-password"
              autoComplete="new-password"
              label="Confirm Password"
              placeholder="Re-enter new password"
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />

            <p className="text-[11px] leading-[15px] text-[#6B7280]">
              Minimum 6 characters required. Use uppercase, lowercase, a number, and a symbol for stronger security.
            </p>

            <Button
              type="submit"
              fullWidth
              isLoading={isSubmitting}
              disabled={!hasResetSession}
            >
              Reset Password
            </Button>
          </form>
        ) : (
          <div className="flex flex-col gap-[14px] rounded-[8px] border border-[#C4E3DC] bg-[#EEF9F6] px-[16px] py-[14px]">
            <Alert
              variant="success"
              title="Password Reset Successful"
              className="border-0 bg-transparent p-0"
            >
              Your password has been updated. You can now sign in with your new password.
            </Alert>
            <Button
              type="button"
              variant="outlineTeal"
              fullWidth
              className="h-[36px] text-[12px]"
              onClick={() => router.replace(AUTH_ROUTES.LOGIN)}
            >
              Back to Login
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
