import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: LucideIcon;
  tone?: "teal" | "blue" | "amber" | "slate" | "green";
  isLoading?: boolean;
}

const iconToneClasses: Record<NonNullable<StatCardProps["tone"]>, string> = {
  teal: "bg-[#EBF5F4] text-[#0F5E5B] border-[#D2E6E4]",
  blue: "bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]",
  amber: "bg-[#FFF8EB] text-[#9A6008] border-[#F2DCAB]",
  green: "bg-[#EEF9F6] text-[#0F6E56] border-[#C4E3DC]",
  slate: "bg-[#F4F4F2] text-[#4B5563] border-[#E5E7EB]",
};

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone = "teal",
  isLoading = false,
}: StatCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-[10px] border border-[#E6E7E4] bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] font-medium text-[#5B6670]">{label}</p>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border",
            iconToneClasses[tone]
          )}
        >
          <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
        </div>
      </div>

      <div className="mt-3">
        {isLoading ? (
          <div className="h-8 w-20 animate-pulse rounded-[6px] bg-[#EFEFED]" />
        ) : (
          <p className="font-heading text-[28px] font-semibold leading-[32px] tracking-[-0.02em] text-[#111827] tabular-nums">
            {value}
          </p>
        )}
        {helper && <p className="mt-1.5 text-[11.5px] text-[#6B7280]">{helper}</p>}
      </div>
    </div>
  );
}
