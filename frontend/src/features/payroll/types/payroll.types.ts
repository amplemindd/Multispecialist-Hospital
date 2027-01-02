import type { PaginationMeta } from "@/types/pagination";

export type PayrollStatus = "PENDING" | "PAID";

export interface PayrollSlip {
  id: string;
  staff_id: string;
  month_year: string;
  gross_amount: string;
  deductions: string;
  net_payable: string;
  payment_status: PayrollStatus;
  paid_at: string | null;
  staff?: {
    id: string;
    employee_code: string;
    first_name: string;
    last_name: string;
    designation: string;
    department_id: string;
  };
}

export interface PayrollListResponse {
  slips: PayrollSlip[];
  pagination: PaginationMeta;
}

export interface PayrollFilters {
  page?: number;
  limit?: number;
  month_year?: string;
  payment_status?: PayrollStatus | "";
  staff_id?: string;
}

export interface GeneratePayrollPayload {
  staff_id: string;
  month_year: string;
  deductions: number;
  base_payable?: number;
  eligible_opd_revenue?: number;
}
