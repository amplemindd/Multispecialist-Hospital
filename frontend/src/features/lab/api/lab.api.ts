import { apiClient } from "@/services/api/axios";
import type { ApiResponse } from "@/types/api";
import type {
  LabOrder,
  LabOrderFilters,
  LabOrderListResponse,
} from "@/features/lab/types/lab.types";

const BASE = "/lab/orders";

export const labApi = {
  async list(filters: LabOrderFilters = {}): Promise<LabOrderListResponse> {
    const params: Record<string, string | number> = {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
    };
    if (filters.status) params.status = filters.status;
    if (filters.category?.trim()) params.category = filters.category.trim();
    if (filters.search?.trim()) params.search = filters.search.trim();
    const { data } = await apiClient.get<ApiResponse<LabOrderListResponse>>(BASE, {
      params,
    });
    return (
      data.data ?? {
        orders: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      }
    );
  },

  async getById(id: string): Promise<LabOrder> {
    const { data } = await apiClient.get<ApiResponse<LabOrder>>(`${BASE}/${id}`);
    if (!data.data) throw new Error("Lab order not found.");
    return data.data;
  },

  async updateStatus(
    id: string,
    status: "SAMPLE_COLLECTED" | "COMPLETED"
  ): Promise<LabOrder> {
    const { data } = await apiClient.patch<ApiResponse<LabOrder>>(
      `${BASE}/${id}/status`,
      { status }
    );
    if (!data.data) throw new Error("Unable to update lab order status.");
    return data.data;
  },

  async uploadReport(id: string, report_pdf_url: string): Promise<LabOrder> {
    const { data } = await apiClient.patch<ApiResponse<LabOrder>>(
      `${BASE}/${id}/report`,
      { report_pdf_url }
    );
    if (!data.data) throw new Error("Unable to upload lab report.");
    return data.data;
  },
};
