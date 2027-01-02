"use client";

import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface PasswordInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  error?: string;
  hasInvalidHighlight?: boolean;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, label, error, hasInvalidHighlight = false, id, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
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
        <div className="relative w-full">
          <input
            ref={ref}
            id={id}
            type={visible ? "text" : "password"}
            aria-invalid={isInvalid}
            className={cn(
              "h-[41px] w-full rounded-[8px] border pl-[14px] pr-[56px] text-[12.5px] font-medium text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:outline-none focus:ring-3",
              isInvalid
                ? "border-[#B42318] bg-[#FEF1F1] focus:border-[#B42318] focus:ring-[#B42318]/15"
                : "border-[#D1D5DB] bg-white focus:border-[#0F5E5B] focus:ring-[#0F5E5B]/15",
              className
            )}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-[14px] top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#0F5E5B] transition-opacity hover:opacity-80 focus:outline-none"
          >
            {visible ? "Hide" : "Show"}
          </button>
        </div>
        {error && (
          <p role="alert" className="text-[11px] font-medium text-[#B42318]">
            {error}
          </p>
        )}
      </div>
    );
  }
);

PasswordInput.displayName = "PasswordInput";
