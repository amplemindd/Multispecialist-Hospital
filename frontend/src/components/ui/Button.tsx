import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "dark" | "outlineTeal" | "dangerOutline";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#0F5E5B] text-white hover:bg-[#0B4B48] focus-visible:ring-[#0F5E5B]/30 border border-transparent",
  secondary:
    "bg-white text-[#111827] hover:bg-[#F7F7F5] focus-visible:ring-[#0F5E5B]/20 border border-[#E6E7E4]",
  dark:
    "bg-[#1E293B] text-white hover:bg-[#0F172A] focus-visible:ring-[#1E293B]/30 border border-transparent",
  outlineTeal:
    "bg-white text-[#0F5E5B] hover:bg-[#F2F8F7] focus-visible:ring-[#0F5E5B]/25 border border-[#B8DBD4]",
  dangerOutline:
    "bg-[#FEF7F7] text-[#B42318] hover:bg-[#FDECEC] focus-visible:ring-[#B42318]/20 border border-[#EED5D5]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      isLoading = false,
      fullWidth = false,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex h-[42px] items-center justify-center gap-2 rounded-[8px] px-4 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-60",
          variantClasses[variant],
          fullWidth && "w-full",
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
