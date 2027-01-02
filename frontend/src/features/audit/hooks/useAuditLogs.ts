"use client";

import { useQuery } from "@tanstack/react-query";
import { auditApi } from "@/features/audit/api/audit.api";
import type { AuditLogFilters } from "@/features/audit/types/audit.types";

export const auditKeys = {
  all: ["audit-logs"] as const,
  list: (filters: AuditLogFilters) => ["audit-logs", "list", filters] as const,
  detail: (id: string) => ["audit-logs", "detail", id] as const,
};

export function useAuditLogs(filters: AuditLogFilters = {}) {
  return useQuery({
    queryKey: auditKeys.list(filters),
    queryFn: () => auditApi.list(filters),
  });
}

export function useAuditLogDetail(id: string | null) {
  return useQuery({
    queryKey: auditKeys.detail(id ?? ""),
    queryFn: () => auditApi.getById(id as string),
    enabled: Boolean(id),
  });
}
