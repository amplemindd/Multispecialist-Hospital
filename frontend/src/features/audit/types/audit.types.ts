import type { PaginationMeta } from "@/types/pagination";

export interface AuditLogEntry {
  id: string;
  actor_user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
  users: {
    id: string;
    username: string;
    email: string;
    role: string;
  } | null;
}

export interface AuditLogListResponse {
  logs: AuditLogEntry[];
  pagination: PaginationMeta;
}

export interface AuditLogFilters {
  page?: number;
  limit?: number;
  action?: string;
  entity_type?: string;
  entity_id?: string;
  actor_user_id?: string;
  from_date?: string;
  to_date?: string;
}
