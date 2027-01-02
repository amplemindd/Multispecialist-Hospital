import { apiClient } from "@/services/api/axios";
import type { ApiResponse } from "@/types/api";
import type {
  CreateStaffPayload,
  StaffDetail,
  StaffFilters,
  StaffListResponse,
  UpdateStaffPayload,
} from "@/features/staff/types/staff.types";

const BASE = "/staff";

export const staffApi = {
  async list(filters: StaffFilters = {}): Promise<StaffListResponse> {
    const params: Record<string, string | number> = {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
    };
    if (filters.search?.trim()) params.search = filters.search.trim();
    if (filters.department_id) params.department_id = filters.department_id;
    if (filters.role) params.role = filters.role;
    if (filters.status) params.status = filters.status;
    const { data } = await apiClient.get<ApiResponse<StaffListResponse>>(BASE, {
      params,
    });
    return (
      data.data ?? {
        staff: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      }
    );
  },

  async listAll(filters: Omit<StaffFilters, "page" | "limit"> = {}): Promise<StaffListResponse["staff"]> {
    const PAGE_SIZE = 100;
    const byId = new Map<string, StaffListResponse["staff"][number]>();

    const firstPage = await staffApi.list({
      ...filters,
      page: 1,
      limit: PAGE_SIZE,
    });
    for (const member of firstPage.staff) {
      byId.set(member.id, member);
    }

    const totalPages = firstPage.pagination.totalPages;
    for (let page = 2; page <= totalPages; page += 1) {
      const nextPage = await staffApi.list({
        ...filters,
        page,
        limit: PAGE_SIZE,
      });
      for (const member of nextPage.staff) {
        byId.set(member.id, member);
      }
    }

    return Array.from(byId.values());
  },

  async getById(id: string): Promise<StaffDetail> {
    const { data } = await apiClient.get<ApiResponse<StaffDetail>>(`${BASE}/${id}`);
    if (!data.data) throw new Error("Staff member not found.");
    return data.data;
  },

  async create(payload: CreateStaffPayload): Promise<{ staff: StaffDetail }> {
    const { data } = await apiClient.post<ApiResponse<{ staff: StaffDetail }>>(
      BASE,
      payload
    );
    if (!data.data) throw new Error("Unable to register staff member.");
    return data.data;
  },

  async update(id: string, payload: UpdateStaffPayload): Promise<StaffDetail> {
    const { data } = await apiClient.patch<ApiResponse<StaffDetail>>(
      `${BASE}/${id}`,
      payload
    );
    if (!data.data) throw new Error("Unable to update staff profile.");
    return data.data;
  },

  async terminate(id: string): Promise<StaffDetail> {
    const { data } = await apiClient.delete<ApiResponse<StaffDetail>>(`${BASE}/${id}`);
    if (!data.data) throw new Error("Unable to terminate staff member.");
    return data.data;
  },
};
