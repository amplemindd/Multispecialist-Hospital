import { apiClient } from "@/services/api/axios";
import type { ApiResponse } from "@/types/api";
import type {
  AuditLogEntry,
  AuditLogFilters,
  AuditLogListResponse,
} from "@/features/audit/types/audit.types";

const BASE = "/audit-logs";

export const auditApi = {
  async list(filters: AuditLogFilters = {}): Promise<AuditLogListResponse> {
    const params: Record<string, string | number> = {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
    };
    if (filters.action?.trim()) params.action = filters.action.trim();
    if (filters.entity_type?.trim()) params.entity_type = filters.entity_type.trim();
    if (filters.entity_id?.trim()) params.entity_id = filters.entity_id.trim();
    if (filters.actor_user_id?.trim()) params.actor_user_id = filters.actor_user_id.trim();
    if (filters.from_date) params.from_date = filters.from_date;
    if (filters.to_date) params.to_date = filters.to_date;

    const { data } = await apiClient.get<ApiResponse<AuditLogListResponse>>(BASE, {
      params,
    });
    return (
      data.data ?? {
        logs: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      }
    );
  },

  async getById(id: string): Promise<AuditLogEntry> {
    const { data } = await apiClient.get<ApiResponse<AuditLogEntry>>(`${BASE}/${id}`);
    if (!data.data) throw new Error("Audit log entry not found.");
    return data.data;
  },
};
