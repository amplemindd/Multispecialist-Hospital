"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { departmentsApi } from "@/features/departments/api/departments.api";
import type {
  CreateDepartmentPayload,
  DepartmentFilters,
  UpdateDepartmentPayload,
} from "@/features/departments/types/department.types";

export const departmentKeys = {
  all: ["departments"] as const,
  list: (filters: DepartmentFilters) => ["departments", "list", filters] as const,
  detail: (id: string) => ["departments", "detail", id] as const,
};

export function useDepartments(filters: DepartmentFilters = {}) {
  return useQuery({
    queryKey: departmentKeys.list(filters),
    queryFn: () => departmentsApi.list(filters),
  });
}

export function useCreateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDepartmentPayload) => departmentsApi.create(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: departmentKeys.all });
    },
  });
}

export function useUpdateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateDepartmentPayload }) =>
      departmentsApi.update(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: departmentKeys.all });
    },
  });
}

export function useDeleteDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => departmentsApi.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: departmentKeys.all });
    },
  });
}
