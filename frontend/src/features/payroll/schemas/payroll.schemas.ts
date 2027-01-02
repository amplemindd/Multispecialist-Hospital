import { z } from "zod";
import { formatCurrency } from "@/lib/formatters";

const MAX_MONEY = 9999999999.99;
const moneyRegex = /^\d+(?:\.\d{1,2})?$/;

export function getCurrentKolkataMonth(): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  return `${year}-${month}`;
}

export interface PayrollStaffContext {
  baseSalary: number | null;
  joiningDate: string | null;
  isCommissionDoctor: boolean;
  salaryType: "FIXED_MONTHLY" | "COMMISSION" | null;
}

const moneyOptional = z
  .string()
  .trim()
  .optional()
  .refine(
    (v) => !v || (moneyRegex.test(v) && Number(v) <= MAX_MONEY),
    "Enter a valid non-negative amount (max 2 decimals)."
  );

export function buildGeneratePayrollSchema(context: PayrollStaffContext) {
  return z
    .object({
      staff_id: z.string().min(1, "Please select a staff member."),
      month_year: z
        .string()
        .regex(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/, "Select a valid month (YYYY-MM)."),
      base_payable: moneyOptional,
      deductions: z
        .string()
        .trim()
        .refine(
          (v) => moneyRegex.test(v) && Number(v) <= MAX_MONEY,
          "Enter a valid non-negative deduction (max 2 decimals)."
        ),
      eligible_opd_revenue: moneyOptional,
    })
    .superRefine((data, ctx) => {
      const currentMonth = getCurrentKolkataMonth();
      if (/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(data.month_year) && data.month_year > currentMonth) {
        ctx.addIssue({
          code: "custom",
          path: ["month_year"],
          message: "Payroll cannot be generated for a future month.",
        });
      }

      const joiningDate = context.joiningDate ? context.joiningDate.slice(0, 10) : null;
      const monthStart = `${data.month_year}-01`;
      if (joiningDate && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(data.month_year)) {
        if (joiningDate.slice(0, 7) > data.month_year) {
          ctx.addIssue({
            code: "custom",
            path: ["month_year"],
            message: "Staff had not joined during the selected payroll month.",
          });
        } else if (joiningDate > monthStart && !data.base_payable?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["base_payable"],
            message: "Approved base payable is required for a mid-month joiner.",
          });
        }
      }

      const basePayableTrimmed = data.base_payable?.trim() ?? "";
      const hasValidBasePayable =
        basePayableTrimmed.length > 0 && moneyRegex.test(basePayableTrimmed);

      if (hasValidBasePayable && context.baseSalary !== null) {
        if (Number(basePayableTrimmed) > context.baseSalary) {
          ctx.addIssue({
            code: "custom",
            path: ["base_payable"],
            message: `Approved base payable cannot exceed configured base salary (${formatCurrency(
              context.baseSalary
            )}).`,
          });
        }
      }

      if (context.isCommissionDoctor) {
        const rev = data.eligible_opd_revenue?.trim() ?? "";
        if (!rev) {
          ctx.addIssue({
            code: "custom",
            path: ["eligible_opd_revenue"],
            message:
              "Approved eligible OPD revenue is required for commission doctors.",
          });
        }
      }

      if (
        context.salaryType === "FIXED_MONTHLY" &&
        moneyRegex.test(data.deductions.trim())
      ) {
        const effectiveGross = hasValidBasePayable
          ? Number(basePayableTrimmed)
          : context.baseSalary;
        if (effectiveGross !== null && Number(data.deductions.trim()) > effectiveGross) {
          ctx.addIssue({
            code: "custom",
            path: ["deductions"],
            message: `Deductions cannot exceed gross amount (${formatCurrency(
              effectiveGross
            )}).`,
          });
        }
      }
    });
}

export const generatePayrollSchema = buildGeneratePayrollSchema({
  baseSalary: null,
  joiningDate: null,
  isCommissionDoctor: false,
  salaryType: null,
});

export type GeneratePayrollFormValues = z.infer<typeof generatePayrollSchema>;
