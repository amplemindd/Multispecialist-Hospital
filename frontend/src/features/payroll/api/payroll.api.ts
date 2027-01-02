import { apiClient } from "@/services/api/axios";
import type { ApiResponse } from "@/types/api";
import type {
  GeneratePayrollPayload,
  PayrollFilters,
  PayrollListResponse,
  PayrollSlip,
} from "@/features/payroll/types/payroll.types";

const BASE = "/payroll";

export const payrollApi = {
  async list(filters: PayrollFilters = {}): Promise<PayrollListResponse> {
    const params: Record<string, string | number> = {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
    };
    if (filters.month_year) params.month_year = filters.month_year;
    if (filters.payment_status) params.payment_status = filters.payment_status;
    if (filters.staff_id) params.staff_id = filters.staff_id;
    const { data } = await apiClient.get<ApiResponse<PayrollListResponse>>(BASE, {
      params,
    });
    return (
      data.data ?? {
        slips: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      }
    );
  },

  async getById(id: string): Promise<PayrollSlip> {
    const { data } = await apiClient.get<ApiResponse<PayrollSlip>>(`${BASE}/${id}`);
    if (!data.data) throw new Error("Payroll slip not found.");
    return data.data;
  },

  async generate(payload: GeneratePayrollPayload): Promise<PayrollSlip> {
    const { data } = await apiClient.post<ApiResponse<PayrollSlip>>(
      `${BASE}/generate`,
      payload
    );
    if (!data.data) throw new Error("Unable to generate payroll slip.");
    return data.data;
  },

  async markPaid(id: string): Promise<PayrollSlip> {
    const { data } = await apiClient.patch<ApiResponse<PayrollSlip>>(
      `${BASE}/${id}/pay`,
      {}
    );
    if (!data.data) throw new Error("Unable to mark payroll slip as paid.");
    return data.data;
  },
};
