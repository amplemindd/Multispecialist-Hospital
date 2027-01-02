import { apiClient } from "@/services/api/axios";
import type { ApiResponse } from "@/types/api";
import type { UserRole } from "@/constants/roles";
import type { UserStatus } from "@/types/auth";
import type {
  CreateUserPayload,
  ManagedUser,
  UserFilters,
} from "@/features/users/types/user.types";

const BASE = "/users";

export const usersApi = {
  async list(filters: UserFilters = {}): Promise<ManagedUser[]> {
    const params: Record<string, string> = {};
    if (filters.role) params.role = filters.role;
    if (filters.status) params.status = filters.status;
    if (filters.search?.trim()) params.search = filters.search.trim();
    const { data } = await apiClient.get<ApiResponse<ManagedUser[]>>(BASE, { params });
    return data.data ?? [];
  },

  async getById(id: string): Promise<ManagedUser> {
    const { data } = await apiClient.get<ApiResponse<ManagedUser>>(`${BASE}/${id}`);
    if (!data.data) throw new Error("User account not found.");
    return data.data;
  },

  async create(payload: CreateUserPayload): Promise<ManagedUser> {
    const { data } = await apiClient.post<ApiResponse<ManagedUser>>(BASE, payload);
    if (!data.data) throw new Error("Unable to create user account.");
    return data.data;
  },

  async updateRole(id: string, role: UserRole): Promise<ManagedUser> {
    const { data } = await apiClient.patch<ApiResponse<ManagedUser>>(
      `${BASE}/${id}/role`,
      { role }
    );
    if (!data.data) throw new Error("Unable to update role.");
    return data.data;
  },

  async updateStatus(id: string, status: UserStatus): Promise<ManagedUser> {
    const { data } = await apiClient.patch<ApiResponse<ManagedUser>>(
      `${BASE}/${id}/status`,
      { status }
    );
    if (!data.data) throw new Error("Unable to update status.");
    return data.data;
  },

  async updateFloors(id: string, allowed_floor_ids: string[]): Promise<ManagedUser> {
    const { data } = await apiClient.patch<ApiResponse<ManagedUser>>(
      `${BASE}/${id}/floors`,
      { allowed_floor_ids }
    );
    if (!data.data) throw new Error("Unable to update assigned floors.");
    return data.data;
  },

  async resetPassword(id: string, newPassword: string): Promise<ManagedUser> {
    const { data } = await apiClient.patch<ApiResponse<ManagedUser>>(
      `${BASE}/${id}/reset-password`,
      { newPassword }
    );
    if (!data.data) throw new Error("Unable to reset password.");
    return data.data;
  },

  async unlock(id: string): Promise<ManagedUser> {
    const { data } = await apiClient.patch<ApiResponse<ManagedUser>>(
      `${BASE}/${id}/unlock`
    );
    if (!data.data) throw new Error("Unable to unlock account.");
    return data.data;
  },
};
