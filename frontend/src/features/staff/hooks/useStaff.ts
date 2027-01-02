"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { staffApi } from "@/features/staff/api/staff.api";
import type {
  CreateStaffPayload,
  StaffFilters,
  UpdateStaffPayload,
} from "@/features/staff/types/staff.types";
import { userKeys } from "@/features/users/hooks/useUsers";
import { departmentKeys } from "@/features/departments/hooks/useDepartments";
import { floorKeys } from "@/features/floors/hooks/useFloors";

export const staffKeys = {
  all: ["staff"] as const,
  list: (filters: StaffFilters) => ["staff", "list", filters] as const,
  allList: (filters: Omit<StaffFilters, "page" | "limit">) =>
    ["staff", "all-list", filters] as const,
  detail: (id: string) => ["staff", "detail", id] as const,
};

export function useStaffList(filters: StaffFilters = {}) {
  return useQuery({
    queryKey: staffKeys.list(filters),
    queryFn: () => staffApi.list(filters),
  });
}

export function useAllStaff(filters: Omit<StaffFilters, "page" | "limit"> = {}) {
  return useQuery({
    queryKey: staffKeys.allList(filters),
    queryFn: () => staffApi.listAll(filters),
    staleTime: 60_000,
  });
}

export function useStaffDetail(id: string) {
  return useQuery({
    queryKey: staffKeys.detail(id),
    queryFn: () => staffApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateStaffPayload) => staffApi.create(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: staffKeys.all });
      void qc.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useUpdateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateStaffPayload }) =>
      staffApi.update(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: staffKeys.all });
      void qc.invalidateQueries({ queryKey: departmentKeys.all });
      void qc.invalidateQueries({ queryKey: floorKeys.all });
    },
  });
}

export function useTerminateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => staffApi.terminate(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: staffKeys.all });
      void qc.invalidateQueries({ queryKey: userKeys.all });
      void qc.invalidateQueries({ queryKey: departmentKeys.all });
      void qc.invalidateQueries({ queryKey: floorKeys.all });
    },
  });
}
