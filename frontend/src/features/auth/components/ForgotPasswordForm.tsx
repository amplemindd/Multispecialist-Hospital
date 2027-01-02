"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/features/auth/schemas/auth.schemas";
import { authApi } from "@/features/auth/api/auth.api";
import { extractApiError } from "@/services/api/error";
import { tokenStorage } from "@/services/api/tokenStorage";
import { AUTH_ROUTES } from "@/constants/routes";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setErrorMessage(null);
    setInfoMessage(null);
    tokenStorage.clearPendingResetToken();

    try {
      const response = await authApi.forgotPassword({
        email: values.email.trim(),
      });

      const resetToken = response.data?.resetToken;
      if (resetToken) {
        // Hold token strictly in sessionStorage — never display in UI or URL.
        tokenStorage.setPendingResetToken(resetToken);
        router.push(AUTH_ROUTES.RESET_PASSWORD);
        return;
      }

      // Backend returned 200 without a token (silent enumeration protection).
      setInfoMessage(
        "If this email is registered and active, your password reset session is ready. Please verify your email address or contact your administrator."
      );
    } catch (error) {
      const parsed = extractApiError(
        error,
        "Unable to process your password reset request right now."
      );
      setErrorMessage(parsed.message);
    }
  };

  return (
    <div className="w-full max-w-[440px] rounded-[12px] border border-[#E6E7E4] bg-white px-[32px] pb-[34px] pt-[38px] shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:px-[38px]">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-[20px]">
        <Link
          href={AUTH_ROUTES.LOGIN}
          className="w-fit text-[12px] font-semibold text-[#0F5E5B] hover:underline"
        >
          ← Back to Sign In
        </Link>

        <div className="flex flex-col gap-[8px]">
          <span className="inline-flex w-fit items-center rounded-full border border-[#D2E6E4] bg-[#EBF5F4] px-[10px] py-[4px] text-[10.5px] font-semibold text-[#0F5E5B]">
            Step 1 of 2 &nbsp;·&nbsp; Enter Email
          </span>
          <h2 className="font-heading text-[24px] font-bold leading-tight tracking-[-0.02em] text-[#111827]">
            Forgot Password
          </h2>
          <p className="text-[13px] leading-[19px] text-[#5B6670]">
            Enter your registered hospital email address to continue resetting your password.
          </p>
        </div>

        {errorMessage && <Alert variant="error">{errorMessage}</Alert>}
        {infoMessage && <Alert variant="info">{infoMessage}</Alert>}

        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          label="Registered Email"
          placeholder="admin@centralhospital.org"
          error={errors.email?.message}
          {...register("email")}
        />

        <Button type="submit" fullWidth isLoading={isSubmitting}>
          Continue
        </Button>

        <Alert variant="security">
          Password reset sessions remain active for 15 minutes.
        </Alert>
      </form>
    </div>
  );
}
