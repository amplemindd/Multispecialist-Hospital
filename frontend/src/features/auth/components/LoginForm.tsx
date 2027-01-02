"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  loginSchema,
  type LoginFormValues,
} from "@/features/auth/schemas/auth.schemas";
import { extractApiError } from "@/services/api/error";
import { AUTH_ROUTES, getRoleHomeRoute } from "@/constants/routes";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

export function LoginForm() {
  const router = useRouter();
  const { login, isAuthenticated, isLoading, user } = useAuth();
  const [authError, setAuthError] = useState<{
    message: string;
    statusCode: number | null;
  } | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: true,
    },
  });

  const rememberMe = useWatch({ control, name: "rememberMe" }) ?? true;

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      router.replace(getRoleHomeRoute(user.role));
    }
  }, [isLoading, isAuthenticated, user, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      const signedInUser = await login(
        { email: values.email.trim(), password: values.password },
        values.rememberMe
      );
      router.replace(getRoleHomeRoute(signedInUser.role));
    } catch (error) {
      const parsed = extractApiError(
        error,
        "Invalid email address or password. Please check your credentials and try again."
      );
      setAuthError({
        message:
          parsed.statusCode === 401
            ? "Invalid email address or password. Please check your credentials and try again."
            : parsed.message,
        statusCode: parsed.statusCode,
      });
    }
  };

  const highlightInvalidCredentials = authError?.statusCode === 401;

  return (
    <div className="w-full max-w-[440px] rounded-[12px] border border-[#E6E7E4] bg-white px-[32px] pb-[34px] pt-[38px] shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:px-[38px]">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-[18px]">
        <div className="flex flex-col gap-[6px]">
          <span className="text-[10px] font-bold tracking-[0.06em] text-[#0F5E5B]">
            AUTHORIZED STAFF SIGN IN
          </span>
          <h2 className="font-heading text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#111827]">
            Sign in to MHMS
          </h2>
          <p className="text-[12.5px] leading-[18px] text-[#5B6670]">
            Enter your hospital email and password to continue.
          </p>
        </div>

        {authError && (
          <Alert variant="error">{authError.message}</Alert>
        )}

        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          label="Email Address"
          placeholder="admin@centralhospital.org"
          hasInvalidHighlight={highlightInvalidCredentials}
          error={errors.email?.message}
          {...register("email")}
        />

        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          label="Password"
          placeholder="Enter your password"
          hasInvalidHighlight={highlightInvalidCredentials}
          error={errors.password?.message}
          {...register("password")}
        />

        {highlightInvalidCredentials && (
          <p className="-mt-[6px] text-[11px] font-normal text-[#B42318]">
            Account locks temporarily after 5 failed sign-in attempts.
          </p>
        )}

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            role="checkbox"
            aria-checked={rememberMe}
            onClick={() => setValue("rememberMe", !rememberMe)}
            className="inline-flex items-center gap-[8px] text-[11.5px] font-medium text-[#5B6670] focus:outline-none"
          >
            <span
              className={`flex h-[15px] w-[15px] items-center justify-center rounded-[4px] border transition-colors ${
                rememberMe
                  ? "border-[#0F5E5B] bg-[#0F5E5B] text-white"
                  : "border-[#CBD5E1] bg-white"
              }`}
            >
              {rememberMe && <Check className="h-[10px] w-[10px] stroke-[3]" aria-hidden="true" />}
            </span>
            Remember me on this device
          </button>

          <Link
            href={AUTH_ROUTES.FORGOT_PASSWORD}
            className="text-[11.5px] font-semibold text-[#0F5E5B] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth isLoading={isSubmitting}>
          Sign In
        </Button>
      </form>
    </div>
  );
}
