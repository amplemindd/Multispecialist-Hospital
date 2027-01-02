"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  useMarkPayrollPaid,
  usePayrollDetail,
} from "@/features/payroll/hooks/usePayroll";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ErrorState } from "@/components/shared/FeedbackStates";
import { Button } from "@/components/ui/Button";
import { formatCurrency, formatDateTime, formatMonthYear } from "@/lib/formatters";
import { extractApiError } from "@/services/api/error";

export function PayrollSlipDetailView({ slipId }: { slipId: string }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const { data: slip, isLoading, isError, error, refetch } = usePayrollDetail(slipId);
  const markPaidMutation = useMarkPayrollPaid();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded bg-[#E6E7E4]" />
        <div className="h-72 animate-pulse rounded-[10px] border border-[#E6E7E4] bg-white" />
      </div>
    );
  }

  if (isError || !slip) {
    return (
      <div>
        <PageHeader
          title="Payroll Slip Details"
          backHref={SUPER_ADMIN_ROUTES.PAYROLL}
          backLabel="Back to Salary & Payroll"
        />
        <ErrorState
          message={extractApiError(error, "Payroll slip could not be loaded.").message}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const employeeName = slip.staff
    ? `${slip.staff.first_name} ${slip.staff.last_name}`
    : "Staff Member";

  const handleMarkPaid = async () => {
    setPayError(null);
    try {
      await markPaidMutation.mutateAsync(slip.id);
      toast.success("Payroll slip marked as paid.");
      setConfirmOpen(false);
    } catch (err) {
      setPayError(extractApiError(err, "Unable to mark slip as paid.").message);
    }
  };

  return (
    <div>
      <PageHeader
        title="Payroll Slip Details"
        description={`${employeeName} · ${formatMonthYear(slip.month_year)}`}
        backHref={SUPER_ADMIN_ROUTES.PAYROLL}
        backLabel="Back to Salary & Payroll"
        actions={
          slip.payment_status === "PENDING" ? (
            <Button
              onClick={() => {
                setPayError(null);
                setConfirmOpen(true);
              }}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Mark as Paid
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEFED] pb-4">
              <div>
                <h2 className="font-heading text-[18px] font-semibold text-[#111827]">
                  {employeeName}
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#5B6670]">
                  {slip.staff?.designation ?? "—"}
                  {slip.staff?.employee_code ? ` · ${slip.staff.employee_code}` : ""}
                </p>
              </div>
              <StatusBadge value={slip.payment_status} />
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                  Payroll Month
                </p>
                <p className="mt-1 text-[14px] font-semibold text-[#111827]">
                  {formatMonthYear(slip.month_year)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                  Payment Recorded On
                </p>
                <p className="mt-1 text-[14px] font-medium text-[#374151]">
                  {slip.paid_at ? formatDateTime(slip.paid_at) : "Not yet paid"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
            <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
              Salary Breakdown
            </h2>
            <div className="mt-4 divide-y divide-[#EFEFED]">
              <div className="flex items-center justify-between py-3 text-[13.5px]">
                <span className="text-[#5B6670]">Gross Amount</span>
                <span className="font-semibold tabular-nums text-[#111827]">
                  {formatCurrency(slip.gross_amount)}
                </span>
              </div>
              <div className="flex items-center justify-between py-3 text-[13.5px]">
                <span className="text-[#5B6670]">Deductions</span>
                <span className="font-semibold tabular-nums text-[#B42318]">
                  − {formatCurrency(slip.deductions)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-4 text-[15px]">
                <span className="font-semibold text-[#111827]">Net Payable</span>
                <span className="font-heading text-[22px] font-semibold tabular-nums text-[#0F5E5B]">
                  {formatCurrency(slip.net_payable)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div className="rounded-[10px] border border-[#D2E6E4] bg-[#EBF5F4] p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0F5E5B]">
              Net Payable
            </p>
            <p className="mt-2 font-heading text-[34px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-[#0F4C4A]">
              {formatCurrency(slip.net_payable)}
            </p>
            <p className="mt-3 text-[12px] leading-[18px] text-[#355855]">
              {slip.payment_status === "PAID"
                ? `Payment confirmation recorded on ${formatDateTime(slip.paid_at)}.`
                : "Pending external disbursement confirmation."}
            </p>
            {slip.payment_status === "PENDING" && (
              <Button
                className="mt-5"
                fullWidth
                onClick={() => {
                  setPayError(null);
                  setConfirmOpen(true);
                }}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Mark Payroll as Paid
              </Button>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          setConfirmOpen(false);
          setPayError(null);
        }}
        onConfirm={handleMarkPaid}
        title="Mark Payroll as Paid"
        variant="primary"
        description={
          <>
            Confirm external payment of{" "}
            <span className="font-semibold text-[#111827]">
              {formatCurrency(slip.net_payable)}
            </span>{" "}
            for <span className="font-semibold text-[#111827]">{employeeName}</span> (
            {formatMonthYear(slip.month_year)})?
          </>
        }
        confirmLabel="Confirm Payment"
        isLoading={markPaidMutation.isPending}
        error={payError}
      />
    </div>
  );
}
