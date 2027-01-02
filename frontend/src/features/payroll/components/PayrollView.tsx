"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, Plus, Wallet } from "lucide-react";
import { toast } from "sonner";
import {
  useGeneratePayroll,
  useMarkPayrollPaid,
  usePayrollList,
} from "@/features/payroll/hooks/usePayroll";
import { useAllStaff } from "@/features/staff/hooks/useStaff";
import type {
  PayrollSlip,
  PayrollStatus,
} from "@/features/payroll/types/payroll.types";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";
import { GeneratePayrollForm } from "@/features/payroll/components/GeneratePayrollForm";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { Pagination } from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Select } from "@/components/shared/Select";
import { Modal } from "@/components/shared/Modal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { formatCurrency, formatDateTime, formatMonthYear } from "@/lib/formatters";
import { extractApiError } from "@/services/api/error";

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All Payment Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "PAID", label: "Paid" },
];

export function PayrollView() {
  const [page, setPage] = useState(1);
  const [monthYear, setMonthYear] = useState("");
  const [statusFilter, setStatusFilter] = useState<PayrollStatus | "">("");
  const [staffFilter, setStaffFilter] = useState("");
  const [generateOpen, setGenerateOpen] = useState(false);
  const [markPaidTarget, setMarkPaidTarget] = useState<PayrollSlip | null>(null);
  const [markPaidError, setMarkPaidError] = useState<string | null>(null);

  const {
    data: staffList = [],
    isLoading: isStaffLoading,
    isError: isStaffError,
    error: staffLoadError,
  } = useAllStaff();

  const { data, isLoading, isError, error, refetch } = usePayrollList({
    page,
    limit: 20,
    month_year: monthYear || undefined,
    payment_status: statusFilter,
    staff_id: staffFilter || undefined,
  });

  const generateMutation = useGeneratePayroll();
  const markPaidMutation = useMarkPayrollPaid();

  const staffFilterOptions = [
    { value: "", label: "All Staff Members" },
    ...staffList.map((s) => ({
      value: s.id,
      label: `${s.first_name} ${s.last_name}`,
    })),
  ];

  const handleMarkPaid = async () => {
    if (!markPaidTarget) return;
    setMarkPaidError(null);
    try {
      await markPaidMutation.mutateAsync(markPaidTarget.id);
      toast.success("Payroll slip marked as paid.");
      setMarkPaidTarget(null);
    } catch (err) {
      setMarkPaidError(extractApiError(err, "Unable to mark payroll as paid.").message);
    }
  };

  const columns: DataTableColumn<PayrollSlip>[] = [
    {
      key: "staff",
      header: "Staff Member",
      render: (slip) => (
        <div>
          <p className="font-semibold text-[#111827]">
            {slip.staff
              ? `${slip.staff.first_name} ${slip.staff.last_name}`
              : "Staff Member"}
          </p>
          <p className="text-[11.5px] text-[#6B7280]">
            {slip.staff?.designation ?? "—"}
          </p>
        </div>
      ),
    },
    {
      key: "month",
      header: "Month",
      render: (slip) => (
        <span className="font-medium text-[#374151]">
          {formatMonthYear(slip.month_year)}
        </span>
      ),
    },
    {
      key: "gross",
      header: "Gross Amount",
      render: (slip) => (
        <span className="tabular-nums text-[#374151]">
          {formatCurrency(slip.gross_amount)}
        </span>
      ),
    },
    {
      key: "deductions",
      header: "Deductions",
      render: (slip) => (
        <span className="tabular-nums text-[#5B6670]">
          {formatCurrency(slip.deductions)}
        </span>
      ),
    },
    {
      key: "net",
      header: "Net Payable",
      render: (slip) => (
        <span className="font-semibold tabular-nums text-[#111827]">
          {formatCurrency(slip.net_payable)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (slip) => <StatusBadge value={slip.payment_status} />,
    },
    {
      key: "paid_at",
      header: "Paid On",
      render: (slip) => (
        <span className="whitespace-nowrap text-[12px] text-[#5B6670]">
          {formatDateTime(slip.paid_at)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      render: (slip) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          {slip.payment_status === "PENDING" && (
            <button
              type="button"
              onClick={() => {
                setMarkPaidError(null);
                setMarkPaidTarget(slip);
              }}
              title="Mark as paid"
              aria-label={`Mark payroll slip paid for ${slip.staff?.first_name ?? "staff"}`}
              className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#C4E3DC] bg-[#EEF9F6] px-2.5 text-[11.5px] font-semibold text-[#0F6E56] transition-colors hover:bg-[#DEF3EC]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Mark Paid
            </button>
          )}
          <Link
            href={SUPER_ADMIN_ROUTES.payrollDetail(slip.id)}
            aria-label="View payroll slip details"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#D2E6E4] bg-[#EBF5F4] text-[#0F5E5B] transition-colors hover:bg-[#DCECEB]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Salary & Payroll"
        description="Generate monthly salary slips, inspect earnings, and record payment confirmations."
        actions={
          <Button onClick={() => setGenerateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Generate Payroll
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-[10px] border border-[#E6E7E4] bg-white p-4 shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <input
            type="month"
            aria-label="Filter by month"
            value={monthYear}
            onChange={(e) => {
              setMonthYear(e.target.value);
              setPage(1);
            }}
            className="h-[40px] w-full rounded-[8px] border border-[#D1D5DB] bg-white px-3 text-[12.5px] font-medium text-[#111827] focus:border-[#0F5E5B] focus:outline-none focus:ring-3 focus:ring-[#0F5E5B]/15"
          />
        </div>
        <Select
          aria-label="Filter by payment status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as PayrollStatus | "");
            setPage(1);
          }}
          options={STATUS_FILTER_OPTIONS}
        />
        <Select
          aria-label="Filter by staff member"
          value={staffFilter}
          onChange={(e) => {
            setStaffFilter(e.target.value);
            setPage(1);
          }}
          options={staffFilterOptions}
        />
      </div>

      {isError ? (
        <ErrorState
          message={extractApiError(error, "Unable to fetch payroll records.").message}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={data?.slips ?? []}
          getRowKey={(row) => row.id}
          isLoading={isLoading}
          footer={
            data?.pagination ? (
              <Pagination
                pagination={data.pagination}
                onPageChange={setPage}
                itemLabel="payroll slips"
              />
            ) : undefined
          }
          emptyState={
            <EmptyState
              icon={Wallet}
              title="No payroll slips found"
              description="Generate a monthly payroll slip for an active staff member."
              action={
                <Button onClick={() => setGenerateOpen(true)}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Generate Payroll
                </Button>
              }
            />
          }
        />
      )}

      <Modal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        title="Generate Monthly Payroll"
        description="Create a monthly salary slip using configured staff salary rules."
        size="md"
      >
        <GeneratePayrollForm
          staffOptions={staffList}
          isStaffLoading={isStaffLoading}
          staffError={
            isStaffError
              ? extractApiError(staffLoadError, "Unable to load all staff members.")
                  .message
              : null
          }
          onSubmitPayload={async (payload) => {
            await generateMutation.mutateAsync(payload);
            toast.success("Monthly payroll slip generated successfully.");
            setGenerateOpen(false);
          }}
          onCancel={() => setGenerateOpen(false)}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(markPaidTarget)}
        onClose={() => {
          setMarkPaidTarget(null);
          setMarkPaidError(null);
        }}
        onConfirm={handleMarkPaid}
        title="Mark Payroll as Paid"
        variant="primary"
        description={
          <>
            Confirm external payment of{" "}
            <span className="font-semibold text-[#111827]">
              {formatCurrency(markPaidTarget?.net_payable)}
            </span>{" "}
            for{" "}
            <span className="font-semibold text-[#111827]">
              {markPaidTarget?.staff
                ? `${markPaidTarget.staff.first_name} ${markPaidTarget.staff.last_name}`
                : "this staff member"}
            </span>{" "}
            ({formatMonthYear(markPaidTarget?.month_year)})?
          </>
        }
        confirmLabel="Confirm Payment"
        isLoading={markPaidMutation.isPending}
        error={markPaidError}
      />
    </div>
  );
}
