import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, rows = 3, ...props }, ref) => {
    const isInvalid = Boolean(error);

    return (
      <div className="flex w-full flex-col gap-[6px]">
        {label && (
          <label
            htmlFor={id}
            className="text-[11.5px] font-semibold leading-none text-[#374151]"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          aria-invalid={isInvalid}
          className={cn(
            "w-full rounded-[8px] border bg-white px-[12px] py-[10px] text-[12.5px] font-medium text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:outline-none focus:ring-3 disabled:cursor-not-allowed disabled:bg-[#F7F7F5]",
            isInvalid
              ? "border-[#B42318] bg-[#FEF1F1] focus:border-[#B42318] focus:ring-[#B42318]/15"
              : "border-[#D1D5DB] focus:border-[#0F5E5B] focus:ring-[#0F5E5B]/15",
            className
          )}
          {...props}
        />
        {error && (
          <p role="alert" className="text-[11px] font-medium text-[#B42318]">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";
