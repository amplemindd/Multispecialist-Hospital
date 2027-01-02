"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { payrollApi } from "@/features/payroll/api/payroll.api";
import type {
  GeneratePayrollPayload,
  PayrollFilters,
} from "@/features/payroll/types/payroll.types";

export const payrollKeys = {
  all: ["payroll"] as const,
  list: (filters: PayrollFilters) => ["payroll", "list", filters] as const,
  detail: (id: string) => ["payroll", "detail", id] as const,
};

export function usePayrollList(filters: PayrollFilters = {}) {
  return useQuery({
    queryKey: payrollKeys.list(filters),
    queryFn: () => payrollApi.list(filters),
  });
}

export function usePayrollDetail(id: string) {
  return useQuery({
    queryKey: payrollKeys.detail(id),
    queryFn: () => payrollApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useGeneratePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: GeneratePayrollPayload) => payrollApi.generate(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: payrollKeys.all });
    },
  });
}

export function useMarkPayrollPaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => payrollApi.markPaid(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: payrollKeys.all });
    },
  });
}
