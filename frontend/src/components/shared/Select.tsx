import { forwardRef, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: readonly SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, id, options, placeholder, ...props }, ref) => {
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
        <div className="relative">
          <select
            ref={ref}
            id={id}
            aria-invalid={isInvalid}
            className={cn(
              "h-[40px] w-full appearance-none rounded-[8px] border bg-white pl-[12px] pr-[34px] text-[12.5px] font-medium text-[#111827] transition-colors focus:outline-none focus:ring-3 disabled:cursor-not-allowed disabled:bg-[#F7F7F5] disabled:text-[#6B7280]",
              isInvalid
                ? "border-[#B42318] bg-[#FEF1F1] focus:border-[#B42318] focus:ring-[#B42318]/15"
                : "border-[#D1D5DB] focus:border-[#0F5E5B] focus:ring-[#0F5E5B]/15",
              className
            )}
            {...props}
          >
            {placeholder && <option value="">{placeholder}</option>}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-[10px] top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
            aria-hidden="true"
          />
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

Select.displayName = "Select";
