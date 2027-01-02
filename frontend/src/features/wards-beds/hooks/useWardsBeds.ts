"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { wardsBedsApi } from "@/features/wards-beds/api/wardsBeds.api";
import type {
  CreateWardBedPayload,
  UpdateWardBedPayload,
  WardBedFilters,
} from "@/features/wards-beds/types/wardBed.types";
import { floorKeys } from "@/features/floors/hooks/useFloors";

export const wardBedKeys = {
  all: ["wards-beds"] as const,
  list: (filters: WardBedFilters) => ["wards-beds", "list", filters] as const,
  detail: (id: string) => ["wards-beds", "detail", id] as const,
};

export function useWardsBeds(filters: WardBedFilters = {}) {
  return useQuery({
    queryKey: wardBedKeys.list(filters),
    queryFn: () => wardsBedsApi.list(filters),
  });
}

export function useCreateWardBed() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateWardBedPayload) => wardsBedsApi.create(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: wardBedKeys.all });
      void qc.invalidateQueries({ queryKey: floorKeys.all });
    },
  });
}

export function useUpdateWardBed() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateWardBedPayload }) =>
      wardsBedsApi.update(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: wardBedKeys.all });
    },
  });
}

export function useDeleteWardBed() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => wardsBedsApi.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: wardBedKeys.all });
      void qc.invalidateQueries({ queryKey: floorKeys.all });
    },
  });
}
