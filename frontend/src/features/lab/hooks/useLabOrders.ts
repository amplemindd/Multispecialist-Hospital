"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { labApi } from "@/features/lab/api/lab.api";
import type { LabOrderFilters } from "@/features/lab/types/lab.types";

export const labKeys = {
  all: ["lab-orders"] as const,
  list: (filters: LabOrderFilters) => ["lab-orders", "list", filters] as const,
  detail: (id: string) => ["lab-orders", "detail", id] as const,
};

export function useLabOrders(filters: LabOrderFilters = {}) {
  return useQuery({
    queryKey: labKeys.list(filters),
    queryFn: () => labApi.list(filters),
  });
}

export function useLabOrderDetail(id: string | null) {
  return useQuery({
    queryKey: labKeys.detail(id ?? ""),
    queryFn: () => labApi.getById(id as string),
    enabled: Boolean(id),
  });
}

export function useUpdateLabStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "SAMPLE_COLLECTED" | "COMPLETED";
    }) => labApi.updateStatus(id, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: labKeys.all });
    },
  });
}

export function useUploadLabReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, report_pdf_url }: { id: string; report_pdf_url: string }) =>
      labApi.uploadReport(id, report_pdf_url),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: labKeys.all });
    },
  });
}
