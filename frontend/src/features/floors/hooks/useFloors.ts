"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { floorsApi } from "@/features/floors/api/floors.api";
import type {
  CreateFloorPayload,
  FloorFilters,
  UpdateFloorPayload,
} from "@/features/floors/types/floor.types";

export const floorKeys = {
  all: ["floors"] as const,
  list: (filters: FloorFilters) => ["floors", "list", filters] as const,
  detail: (id: string) => ["floors", "detail", id] as const,
};

export function useFloors(filters: FloorFilters = {}) {
  return useQuery({
    queryKey: floorKeys.list(filters),
    queryFn: () => floorsApi.list(filters),
  });
}

export function useCreateFloor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateFloorPayload) => floorsApi.create(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: floorKeys.all });
    },
  });
}

export function useUpdateFloor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateFloorPayload }) =>
      floorsApi.update(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: floorKeys.all });
    },
  });
}

export function useDeleteFloor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => floorsApi.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: floorKeys.all });
    },
  });
}
