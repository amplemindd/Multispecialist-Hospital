"use client";

import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  buildGeneratePayrollSchema,
  getCurrentKolkataMonth,
  type GeneratePayrollFormValues,
  type PayrollStaffContext,
} from "@/features/payroll/schemas/payroll.schemas";
import type { GeneratePayrollPayload } from "@/features/payroll/types/payroll.types";
import type { StaffListItem } from "@/features/staff/types/staff.types";
import { useStaffDetail } from "@/features/staff/hooks/useStaff";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/shared/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { extractApiError } from "@/services/api/error";

interface GeneratePayrollFormProps {
  staffOptions: StaffListItem[];
  isStaffLoading?: boolean;
  staffError?: string | null;
  onSubmitPayload: (payload: GeneratePayrollPayload) => Promise<void>;
  onCancel: () => void;
}

export function GeneratePayrollForm({
  staffOptions,
  isStaffLoading = false,
  staffError = null,
  onSubmitPayload,
  onCancel,
}: GeneratePayrollFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const currentMonth = useMemo(() => getCurrentKolkataMonth(), []);

  const selectOptions = useMemo(
    () =>
      staffOptions
        .filter((s) => s.status !== "TERMINATED")
        .map((s) => ({
          value: s.id,
          label: `${s.first_name} ${s.last_name} — ${s.designation}`,
        })),
    [staffOptions]
  );

  // Track currently selected staff outside form initialization so the Zod resolver
  // always enforces backend rules against the selected staff's live config.
  const [activeStaffId, setActiveStaffId] = useState("");
  const { data: selectedStaff, isFetching: isStaffDetailLoading } =
    useStaffDetail(activeStaffId);

  const isCommissionDoctor =
    selectedStaff?.is_doctor === true && selectedStaff?.salary_type === "COMMISSION";

  const staffContext = useMemo<PayrollStaffContext>(() => {
    if (!selectedStaff) {
      return {
        baseSalary: null,
        joiningDate: null,
        isCommissionDoctor: false,
        salaryType: null,
      };
    }
    const parsedBase =
      selectedStaff.base_salary !== null && selectedStaff.base_salary !== undefined
        ? Number(selectedStaff.base_salary)
        : null;
    return {
      baseSalary: parsedBase !== null && Number.isFinite(parsedBase) ? parsedBase : null,
      joiningDate: selectedStaff.joining_date ?? null,
      isCommissionDoctor,
      salaryType: selectedStaff.salary_type ?? null,
    };
  }, [selectedStaff, isCommissionDoctor]);

  const schema = useMemo(
    () => buildGeneratePayrollSchema(staffContext),
    [staffContext]
  );

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GeneratePayrollFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      staff_id: "",
      month_year: currentMonth,
      base_payable: "",
      deductions: "0",
      eligible_opd_revenue: "",
    },
  });

  const watchedMonth = useWatch({ control, name: "month_year" });
  const isMidMonthJoiner = Boolean(
    selectedStaff?.joining_date &&
      /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(watchedMonth ?? "") &&
      selectedStaff.joining_date.slice(0, 10) > `${watchedMonth}-01` &&
      selectedStaff.joining_date.slice(0, 7) === watchedMonth
  );

  const onSubmit = async (values: GeneratePayrollFormValues) => {
    setServerError(null);
    const payload: GeneratePayrollPayload = {
      staff_id: values.staff_id,
      month_year: values.month_year,
      deductions: Number(values.deductions || 0),
      ...(values.base_payable?.trim()
        ? { base_payable: Number(values.base_payable) }
        : {}),
      ...(isCommissionDoctor && values.eligible_opd_revenue?.trim()
        ? { eligible_opd_revenue: Number(values.eligible_opd_revenue) }
        : {}),
    };
    try {
      await onSubmitPayload(payload);
    } catch (err) {
      setServerError(extractApiError(err, "Unable to generate payroll slip.").message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {staffError && <Alert variant="error">{staffError}</Alert>}
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <Select
        id="payroll_staff_id"
        label="Staff Member"
        placeholder={
          isStaffLoading ? "Loading all staff members..." : "Select active staff member"
        }
        disabled={isStaffLoading}
        options={selectOptions}
        error={errors.staff_id?.message}
        {...register("staff_id", {
          onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
            setActiveStaffId(event.target.value);
          },
        })}
      />

      {selectedStaff && (
        <div className="rounded-[8px] border border-[#D2E6E4] bg-[#F2F8F7] px-3.5 py-2.5 text-[12px] leading-[18px] text-[#0F4C4A]">
          <span className="font-semibold">Configured Base Salary:</span>{" "}
          {formatCurrency(selectedStaff.base_salary)} ·{" "}
          <span className="font-semibold">Type:</span>{" "}
          {isCommissionDoctor
            ? `Commission (${selectedStaff.consultation_share ?? 0}% share)`
            : "Fixed Monthly"}
          {selectedStaff.joining_date && (
            <>
              {" "}
              · <span className="font-semibold">Joined:</span>{" "}
              {formatDate(selectedStaff.joining_date)}
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="payroll_month_year"
          type="month"
          max={currentMonth}
          label="Payroll Month"
          error={errors.month_year?.message}
          {...register("month_year")}
        />
        <Input
          id="payroll_base_payable"
          type="number"
          step="0.01"
          min="0"
          label={
            isMidMonthJoiner
              ? "Approved Base Payable (₹) *"
              : "Approved Base Payable (Optional)"
          }
          placeholder={
            isMidMonthJoiner
              ? "Required for mid-month joiner"
              : "Defaults to base salary"
          }
          error={errors.base_payable?.message}
          {...register("base_payable")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="payroll_deductions"
          type="number"
          step="0.01"
          min="0"
          label="Deductions (₹)"
          error={errors.deductions?.message}
          {...register("deductions")}
        />
        {isCommissionDoctor && (
          <Input
            id="payroll_eligible_revenue"
            type="number"
            step="0.01"
            min="0"
            label="Eligible OPD Revenue (₹) *"
            placeholder="Required for commission"
            error={errors.eligible_opd_revenue?.message}
            {...register("eligible_opd_revenue")}
          />
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          isLoading={isSubmitting}
          disabled={isStaffLoading || (Boolean(activeStaffId) && isStaffDetailLoading)}
        >
          Generate Slip
        </Button>
      </div>
    </form>
  );
}
