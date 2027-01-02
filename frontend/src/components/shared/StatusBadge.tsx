import { cn } from "@/lib/utils";
import { humanizeEnum } from "@/lib/formatters";

type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral" | "teal";

const toneClasses: Record<BadgeTone, string> = {
  success: "bg-[#EEF9F6] text-[#0F6E56] border-[#C4E3DC]",
  warning: "bg-[#FFF8EB] text-[#9A6008] border-[#F2DCAB]",
  danger: "bg-[#FEF2F2] text-[#B42318] border-[#F2CBCB]",
  info: "bg-[#EFF6FF] text-[#1D4ED8] border-[#C7DCFD]",
  teal: "bg-[#EBF5F4] text-[#0F5E5B] border-[#D2E6E4]",
  neutral: "bg-[#F4F4F2] text-[#4B5563] border-[#E5E7EB]",
};

const statusToneMap: Record<string, BadgeTone> = {
  ACTIVE: "success",
  AVAILABLE: "success",
  PAID: "success",
  COMPLETED: "success",

  PENDING: "warning",
  CLEANING: "warning",
  ON_LEAVE: "warning",
  SAMPLE_COLLECTED: "info",

  OCCUPIED: "info",
  MAINTENANCE: "danger",
  INACTIVE: "neutral",
  LOCKED: "danger",
  TERMINATED: "danger",

  SUPER_ADMIN: "teal",
  DOCTOR: "info",
  RECEPTIONIST: "neutral",
  FLOOR_STAFF: "neutral",
  LAB_TECH: "teal",
  BILLING_STAFF: "warning",

  GENERAL: "neutral",
  SEMI_PRIVATE: "info",
  DELUXE: "teal",
  ICU: "danger",
  OT: "warning",
};

interface StatusBadgeProps {
  value: string | null | undefined;
  label?: string;
  tone?: BadgeTone;
  className?: string;
}

export function StatusBadge({ value, label, tone, className }: StatusBadgeProps) {
  const key = (value ?? "").toUpperCase();
  const resolvedTone = tone ?? statusToneMap[key] ?? "neutral";
  const displayText = label ?? humanizeEnum(value);

  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-[3px] text-[11px] font-semibold leading-none",
        toneClasses[resolvedTone],
        className
      )}
    >
      {displayText}
    </span>
  );
}
