import type { Metadata } from "next";
import { AccessDeniedCard } from "@/features/auth/components/AccessDeniedCard";

export const metadata: Metadata = {
  title: "Access Denied — MHMS",
};

export default function UnauthorizedPage() {
  return <AccessDeniedCard />;
}
