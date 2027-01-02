import { apiClient } from "@/services/api/axios";
import type { ApiResponse } from "@/types/api";
import type {
  CreateDepartmentPayload,
  Department,
  DepartmentFilters,
  UpdateDepartmentPayload,
} from "@/features/departments/types/department.types";

const BASE = "/departments";

export const departmentsApi = {
  async list(filters: DepartmentFilters = {}): Promise<Department[]> {
    const params: Record<string, string> = {};
    if (filters.search?.trim()) params.search = filters.search.trim();
    const { data } = await apiClient.get<ApiResponse<Department[]>>(BASE, { params });
    return data.data ?? [];
  },

  async getById(id: string): Promise<Department> {
    const { data } = await apiClient.get<ApiResponse<Department>>(`${BASE}/${id}`);
    if (!data.data) throw new Error("Department not found.");
    return data.data;
  },

  async create(payload: CreateDepartmentPayload): Promise<Department> {
    const { data } = await apiClient.post<ApiResponse<Department>>(BASE, payload);
    if (!data.data) throw new Error("Unable to create department.");
    return data.data;
  },

  async update(id: string, payload: UpdateDepartmentPayload): Promise<Department> {
    const { data } = await apiClient.patch<ApiResponse<Department>>(
      `${BASE}/${id}`,
      payload
    );
    if (!data.data) throw new Error("Unable to update department.");
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete<ApiResponse>(`${BASE}/${id}`);
  },
};
