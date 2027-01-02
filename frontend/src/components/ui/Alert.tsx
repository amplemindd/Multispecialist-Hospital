import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertVariant = "error" | "success" | "info" | "security";

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}

const styles: Record<
  AlertVariant,
  { wrap: string; text: string; icon: typeof AlertCircle; iconColor: string }
> = {
  error: {
    wrap: "border-[#EEC7C7] bg-[#FEF1F1]",
    text: "text-[#B42318]",
    icon: AlertCircle,
    iconColor: "text-[#B42318]",
  },
  success: {
    wrap: "border-[#C4E3DC] bg-[#EEF9F6]",
    text: "text-[#355855]",
    icon: CheckCircle2,
    iconColor: "text-[#0F766E]",
  },
  info: {
    wrap: "border-[#D9E8E6] bg-[#F2F8F7]",
    text: "text-[#0F5E5B]",
    icon: Info,
    iconColor: "text-[#0F5E5B]",
  },
  security: {
    wrap: "border-[#D9E8E6] bg-[#F2F8F7]",
    text: "text-[#0F5E5B]",
    icon: Lock,
    iconColor: "text-[#0F5E5B]",
  },
};

export function Alert({ variant = "info", title, children, className }: AlertProps) {
  const cfg = styles[variant];
  const Icon = cfg.icon;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-[8px] rounded-[8px] border px-[12px] py-[10px]",
        cfg.wrap,
        className
      )}
    >
      <Icon
        className={cn("mt-[1px] h-[14px] w-[14px] shrink-0", cfg.iconColor)}
        aria-hidden="true"
      />
      <div className={cn("flex-1 text-[11.5px] leading-[16px]", cfg.text)}>
        {title && (
          <p className="mb-[2px] text-[12px] font-semibold text-[#0B4F4A]">{title}</p>
        )}
        <div>{children}</div>
      </div>
    </div>
  );
}
