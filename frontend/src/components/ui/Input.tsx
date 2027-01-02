import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hasInvalidHighlight?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hasInvalidHighlight = false, id, ...props }, ref) => {
    const isInvalid = Boolean(error) || hasInvalidHighlight;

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
        <input
          ref={ref}
          id={id}
          aria-invalid={isInvalid}
          className={cn(
            "h-[41px] w-full rounded-[8px] border px-[14px] text-[12.5px] font-medium text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:outline-none focus:ring-3",
            isInvalid
              ? "border-[#B42318] bg-[#FEF1F1] focus:border-[#B42318] focus:ring-[#B42318]/15"
              : "border-[#D1D5DB] bg-white focus:border-[#0F5E5B] focus:ring-[#0F5E5B]/15",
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

Input.displayName = "Input";
