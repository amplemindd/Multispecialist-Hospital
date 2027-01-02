"use client";

import { useQuery } from "@tanstack/react-query";
import { floorsApi } from "@/features/floors/api/floors.api";
import { floorKeys } from "@/features/floors/hooks/useFloors";
import { wardsBedsApi } from "@/features/wards-beds/api/wardsBeds.api";
import { wardBedKeys } from "@/features/wards-beds/hooks/useWardsBeds";
import { departmentsApi } from "@/features/departments/api/departments.api";
import { departmentKeys } from "@/features/departments/hooks/useDepartments";
import { staffApi } from "@/features/staff/api/staff.api";
import { staffKeys } from "@/features/staff/hooks/useStaff";
import { labApi } from "@/features/lab/api/lab.api";
import { labKeys } from "@/features/lab/hooks/useLabOrders";
import { payrollApi } from "@/features/payroll/api/payroll.api";
import { payrollKeys } from "@/features/payroll/hooks/usePayroll";
import { auditApi } from "@/features/audit/api/audit.api";
import { auditKeys } from "@/features/audit/hooks/useAuditLogs";

const DASHBOARD_STALE_TIME = 2 * 60_000;
const DASHBOARD_GC_TIME = 5 * 60_000;

export interface LabStatusSummary {
  PENDING: number;
  SAMPLE_COLLECTED: number;
  COMPLETED: number;
}

const STAFF_COUNT_FILTERS = { page: 1, limit: 1 } as const;
const PAYROLL_PENDING_FILTERS = {
  page: 1,
  limit: 1,
  payment_status: "PENDING" as const,
};
const AUDIT_RECENT_FILTERS = { page: 1, limit: 5 } as const;

async function fetchLabStatusSummary(): Promise<LabStatusSummary> {
  // Single request covers all status counts whenever total orders fit in one page (<= 100).
  const firstPage = await labApi.list({ page: 1, limit: 100 });
  if (firstPage.pagination.totalPages <= 1) {
    const summary: LabStatusSummary = {
      PENDING: 0,
      SAMPLE_COLLECTED: 0,
      COMPLETED: 0,
    };
    for (const order of firstPage.orders) {
      if (order.status in summary) {
        summary[order.status] += 1;
      }
    }
    return summary;
  }

  // Fallback for > 100 lab orders so dashboard totals remain exact.
  const [pending, sampleCollected, completed] = await Promise.all([
    labApi.list({ page: 1, limit: 1, status: "PENDING" }),
    labApi.list({ page: 1, limit: 1, status: "SAMPLE_COLLECTED" }),
    labApi.list({ page: 1, limit: 1, status: "COMPLETED" }),
  ]);

  return {
    PENDING: pending.pagination.total,
    SAMPLE_COLLECTED: sampleCollected.pagination.total,
    COMPLETED: completed.pagination.total,
  };
}

export function useDashboardData() {
  const floorsQuery = useQuery({
    queryKey: floorKeys.list({}),
    queryFn: () => floorsApi.list({}),
    staleTime: DASHBOARD_STALE_TIME,
    gcTime: DASHBOARD_GC_TIME,
  });

  const bedsQuery = useQuery({
    queryKey: wardBedKeys.list({}),
    queryFn: () => wardsBedsApi.list({}),
    staleTime: DASHBOARD_STALE_TIME,
    gcTime: DASHBOARD_GC_TIME,
  });

  const departmentsQuery = useQuery({
    queryKey: departmentKeys.list({}),
    queryFn: () => departmentsApi.list({}),
    staleTime: DASHBOARD_STALE_TIME,
    gcTime: DASHBOARD_GC_TIME,
  });

  const staffQuery = useQuery({
    queryKey: staffKeys.list(STAFF_COUNT_FILTERS),
    queryFn: () => staffApi.list(STAFF_COUNT_FILTERS),
    staleTime: DASHBOARD_STALE_TIME,
    gcTime: DASHBOARD_GC_TIME,
  });

  const labSummaryQuery = useQuery({
    queryKey: [...labKeys.all, "dashboard-summary"] as const,
    queryFn: fetchLabStatusSummary,
    staleTime: DASHBOARD_STALE_TIME,
    gcTime: DASHBOARD_GC_TIME,
  });

  const pendingPayrollQuery = useQuery({
    queryKey: payrollKeys.list(PAYROLL_PENDING_FILTERS),
    queryFn: () => payrollApi.list(PAYROLL_PENDING_FILTERS),
    staleTime: DASHBOARD_STALE_TIME,
    gcTime: DASHBOARD_GC_TIME,
  });

  const auditQuery = useQuery({
    queryKey: auditKeys.list(AUDIT_RECENT_FILTERS),
    queryFn: () => auditApi.list(AUDIT_RECENT_FILTERS),
    staleTime: DASHBOARD_STALE_TIME,
    gcTime: DASHBOARD_GC_TIME,
  });

  return {
    floorsQuery,
    bedsQuery,
    departmentsQuery,
    staffQuery,
    labSummaryQuery,
    pendingPayrollQuery,
    auditQuery,
  };
}
