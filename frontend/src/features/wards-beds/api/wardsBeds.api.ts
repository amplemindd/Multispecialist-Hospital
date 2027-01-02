import { apiClient } from "@/services/api/axios";
import type { ApiResponse } from "@/types/api";
import type {
  CreateWardBedPayload,
  UpdateWardBedPayload,
  WardBed,
  WardBedFilters,
} from "@/features/wards-beds/types/wardBed.types";

const BASE = "/wards-beds";

export const wardsBedsApi = {
  async list(filters: WardBedFilters = {}): Promise<WardBed[]> {
    const params: Record<string, string> = {};
    if (filters.floor_id) params.floor_id = filters.floor_id;
    if (filters.ward_type) params.ward_type = filters.ward_type;
    if (filters.status) params.status = filters.status;
    const { data } = await apiClient.get<ApiResponse<WardBed[]>>(BASE, { params });
    return data.data ?? [];
  },

  async getById(id: string): Promise<WardBed> {
    const { data } = await apiClient.get<ApiResponse<WardBed>>(`${BASE}/${id}`);
    if (!data.data) throw new Error("Ward or bed record not found.");
    return data.data;
  },

  async create(payload: CreateWardBedPayload): Promise<WardBed> {
    const { data } = await apiClient.post<ApiResponse<WardBed>>(BASE, payload);
    if (!data.data) throw new Error("Unable to create ward or bed.");
    return data.data;
  },

  async update(id: string, payload: UpdateWardBedPayload): Promise<WardBed> {
    const { data } = await apiClient.patch<ApiResponse<WardBed>>(
      `${BASE}/${id}`,
      payload
    );
    if (!data.data) throw new Error("Unable to update ward or bed.");
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete<ApiResponse>(`${BASE}/${id}`);
  },
};
