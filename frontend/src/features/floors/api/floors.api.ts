import { apiClient } from "@/services/api/axios";
import type { ApiResponse } from "@/types/api";
import type {
  CreateFloorPayload,
  Floor,
  FloorFilters,
  UpdateFloorPayload,
} from "@/features/floors/types/floor.types";

const BASE = "/floors";

export const floorsApi = {
  async list(filters: FloorFilters = {}): Promise<Floor[]> {
    const params: Record<string, string> = {};
    if (filters.status) params.status = filters.status;
    const { data } = await apiClient.get<ApiResponse<Floor[]>>(BASE, { params });
    return data.data ?? [];
  },

  async getById(id: string): Promise<Floor> {
    const { data } = await apiClient.get<ApiResponse<Floor>>(`${BASE}/${id}`);
    if (!data.data) throw new Error("Floor not found.");
    return data.data;
  },

  async create(payload: CreateFloorPayload): Promise<Floor> {
    const { data } = await apiClient.post<ApiResponse<Floor>>(BASE, payload);
    if (!data.data) throw new Error("Unable to create floor.");
    return data.data;
  },

  async update(id: string, payload: UpdateFloorPayload): Promise<Floor> {
    const { data } = await apiClient.patch<ApiResponse<Floor>>(`${BASE}/${id}`, payload);
    if (!data.data) throw new Error("Unable to update floor.");
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete<ApiResponse>(`${BASE}/${id}`);
  },
};
