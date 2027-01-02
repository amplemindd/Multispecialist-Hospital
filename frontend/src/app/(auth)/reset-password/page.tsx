import type { Metadata } from "next";
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password — MHMS",
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
