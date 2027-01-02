import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#E6E7E4] bg-[#F7F7F5]">
        <Icon className="h-5 w-5 text-[#6B7280]" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-[15px] font-semibold text-[#111827]">{title}</h3>
      <p className="mt-1 max-w-[380px] text-[12.5px] leading-[18px] text-[#5B6670]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[10px] border border-[#EEC7C7] bg-[#FEF7F7] px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#F2CBCB] bg-[#FEF2F2]">
        <AlertCircle className="h-5 w-5 text-[#B42318]" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-[15px] font-semibold text-[#111827]">{title}</h3>
      <p className="mt-1 max-w-[420px] text-[12.5px] leading-[18px] text-[#7A271A]">
        {message}
      </p>
      {onRetry && (
        <Button
          variant="secondary"
          className="mt-4 h-[36px] px-4 text-[12.5px]"
          onClick={onRetry}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}
