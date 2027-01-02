"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Building2,
  ClipboardList,
  FlaskConical,
  Layers,
  Users,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import type { BedStatus, WardBed } from "@/features/wards-beds/types/wardBed.types";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { Modal } from "@/components/shared/Modal";
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates";
import { Button } from "@/components/ui/Button";
import {
  formatCurrency,
  formatDateTime,
  humanizeEnum,
} from "@/lib/formatters";

const BED_STATUS_COLORS: Record<BedStatus, string> = {
  AVAILABLE: "#0F6E56",
  OCCUPIED: "#3B6FA8",
  CLEANING: "#B7832F",
  MAINTENANCE: "#B44C43",
};

const LAB_STATUS_COLORS = {
  PENDING: "#B7832F",
  SAMPLE_COLLECTED: "#3B6FA8",
  COMPLETED: "#0F6E56",
} as const;

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  payload?: { label?: string; count?: number; color?: string };
}

function MinimalChartTooltip({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  unit: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const label = item.payload?.label ?? item.name ?? "";
  const count = item.payload?.count ?? item.value ?? 0;
  const color = item.payload?.color ?? "#0F5E5B";

  return (
    <div className="rounded-[8px] border border-[#E6E7E4] bg-white px-3 py-2 text-[12px] shadow-[0_6px_18px_rgba(15,23,42,0.08)]">
      <div className="flex items-center gap-2">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
        <span className="font-medium text-[#374151]">{label}</span>
        <span className="ml-1 font-semibold tabular-nums text-[#111827]">
          {count} {unit}
        </span>
      </div>
    </div>
  );
}

const BED_DETAIL_COLUMNS: DataTableColumn<WardBed>[] = [
  {
    key: "bed_number",
    header: "Bed No.",
    render: (bed) => (
      <span className="font-semibold tabular-nums text-[#111827]">
        {bed.bed_number}
      </span>
    ),
  },
  {
    key: "ward",
    header: "Ward",
    render: (bed) => (
      <div>
        <p className="font-medium text-[#111827]">{bed.ward_name}</p>
        <p className="text-[11.5px] text-[#6B7280]">{bed.ward_code}</p>
      </div>
    ),
  },
  {
    key: "ward_type",
    header: "Type",
    render: (bed) => <StatusBadge value={bed.ward_type} />,
  },
  {
    key: "floor",
    header: "Floor",
    render: (bed) =>
      bed.floors ? (
        <span className="text-[#374151]">
          Floor {bed.floors.floor_number} · {bed.floors.floor_name}
        </span>
      ) : (
        <span className="text-[#9CA3AF]">—</span>
      ),
  },
  {
    key: "charge",
    header: "Daily Charge",
    render: (bed) => (
      <span className="font-medium tabular-nums text-[#111827]">
        {formatCurrency(bed.charge_per_day)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    render: (bed) => <StatusBadge value={bed.status} />,
  },
];

const CARD_INTERACTION_CLASS =
  "group block w-full rounded-[10px] text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F5E5B]/20 [&>div]:transition-all [&>div]:duration-150 hover:[&>div]:border-[#C9DAD7] hover:[&>div]:shadow-[0_4px_12px_rgba(15,94,91,0.06)]";

export function SuperAdminDashboardView() {
  const {
    floorsQuery,
    bedsQuery,
    departmentsQuery,
    staffQuery,
    labSummaryQuery,
    pendingPayrollQuery,
    auditQuery,
  } = useDashboardData();

  const [selectedBedStatus, setSelectedBedStatus] = useState<BedStatus | "ALL" | null>(
    null
  );

  const bedSummary = useMemo(() => {
    const beds = bedsQuery.data ?? [];
    const counts = { AVAILABLE: 0, OCCUPIED: 0, CLEANING: 0, MAINTENANCE: 0 };
    for (const bed of beds) {
      if (bed.status in counts) counts[bed.status] += 1;
    }
    return { total: beds.length, ...counts };
  }, [bedsQuery.data]);

  const bedChartData = useMemo(
    () =>
      (
        [
          { status: "AVAILABLE", label: "Available", count: bedSummary.AVAILABLE },
          { status: "OCCUPIED", label: "Occupied", count: bedSummary.OCCUPIED },
          { status: "CLEANING", label: "Cleaning", count: bedSummary.CLEANING },
          {
            status: "MAINTENANCE",
            label: "Maintenance",
            count: bedSummary.MAINTENANCE,
          },
        ] as const
      ).map((item) => ({
        ...item,
        color: BED_STATUS_COLORS[item.status],
      })),
    [bedSummary]
  );

  const activeBedChartData = useMemo(
    () => bedChartData.filter((item) => item.count > 0),
    [bedChartData]
  );

  const filteredModalBeds = useMemo(() => {
    const allBeds = bedsQuery.data ?? [];
    if (!selectedBedStatus || selectedBedStatus === "ALL") return allBeds;
    return allBeds.filter((bed) => bed.status === selectedBedStatus);
  }, [bedsQuery.data, selectedBedStatus]);

  const departmentsPreview = useMemo(
    () => (departmentsQuery.data ?? []).slice(0, 6),
    [departmentsQuery.data]
  );

  const maxDeptStaff = useMemo(() => {
    let max = 0;
    for (const dept of departmentsPreview) {
      max = Math.max(max, dept._count?.staff ?? 0);
    }
    return max;
  }, [departmentsPreview]);

  const labSummary = useMemo(
    () =>
      labSummaryQuery.data ?? {
        PENDING: 0,
        SAMPLE_COLLECTED: 0,
        COMPLETED: 0,
      },
    [labSummaryQuery.data]
  );

  const labChartData = useMemo(
    () => [
      {
        label: "Pending",
        count: labSummary.PENDING,
        color: LAB_STATUS_COLORS.PENDING,
      },
      {
        label: "Sample Collected",
        count: labSummary.SAMPLE_COLLECTED,
        color: LAB_STATUS_COLORS.SAMPLE_COLLECTED,
      },
      {
        label: "Completed",
        count: labSummary.COMPLETED,
        color: LAB_STATUS_COLORS.COMPLETED,
      },
    ],
    [labSummary]
  );

  const anyPrimaryError =
    floorsQuery.isError &&
    bedsQuery.isError &&
    departmentsQuery.isError &&
    staffQuery.isError;

  if (anyPrimaryError) {
    return (
      <div>
        <PageHeader
          title="Super Admin Dashboard"
          description="Live hospital administration overview across floors, beds, departments, staff, lab orders, and payroll."
        />
        <ErrorState
          message="Unable to load dashboard data from the server. Please verify the backend service is running and retry."
          onRetry={() => {
            void floorsQuery.refetch();
            void bedsQuery.refetch();
            void departmentsQuery.refetch();
            void staffQuery.refetch();
            void labSummaryQuery.refetch();
            void pendingPayrollQuery.refetch();
            void auditQuery.refetch();
          }}
        />
      </div>
    );
  }

  const availableRate =
    bedSummary.total > 0
      ? Math.round((bedSummary.AVAILABLE / bedSummary.total) * 100)
      : 0;

  return (
    <div>
      <PageHeader
        title="Super Admin Dashboard"
        description="Operational summary based on live hospital configuration, workforce, lab orders, payroll, and audit records."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href={SUPER_ADMIN_ROUTES.FLOORS}
          className={CARD_INTERACTION_CLASS}
          aria-label="View Hospital Floors"
        >
          <StatCard
            label="Hospital Floors"
            value={floorsQuery.data?.length ?? 0}
            helper="Configured floors"
            icon={Layers}
            tone="teal"
            isLoading={floorsQuery.isLoading}
          />
        </Link>

        <button
          type="button"
          onClick={() => setSelectedBedStatus("AVAILABLE")}
          className={CARD_INTERACTION_CLASS}
          aria-label="View available beds details"
        >
          <StatCard
            label="Available Beds"
            value={bedSummary.AVAILABLE}
            helper={`Out of ${bedSummary.total} total beds · Click to view`}
            icon={BedDouble}
            tone="green"
            isLoading={bedsQuery.isLoading}
          />
        </button>

        <Link
          href={SUPER_ADMIN_ROUTES.DEPARTMENTS}
          className={CARD_INTERACTION_CLASS}
          aria-label="View Hospital Departments"
        >
          <StatCard
            label="Departments"
            value={departmentsQuery.data?.length ?? 0}
            helper="Active hospital departments"
            icon={Building2}
            tone="blue"
            isLoading={departmentsQuery.isLoading}
          />
        </Link>

        <Link
          href={SUPER_ADMIN_ROUTES.STAFF}
          className={CARD_INTERACTION_CLASS}
          aria-label="View Staff Members"
        >
          <StatCard
            label="Staff Members"
            value={staffQuery.data?.pagination.total ?? 0}
            helper="Registered employees & doctors"
            icon={Users}
            tone="slate"
            isLoading={staffQuery.isLoading}
          />
        </Link>

        <Link
          href={SUPER_ADMIN_ROUTES.LAB_ORDERS}
          className={CARD_INTERACTION_CLASS}
          aria-label="View Pending Lab Orders"
        >
          <StatCard
            label="Pending Lab Orders"
            value={labSummary.PENDING}
            helper="Awaiting sample collection"
            icon={FlaskConical}
            tone="amber"
            isLoading={labSummaryQuery.isLoading}
          />
        </Link>

        <Link
          href={SUPER_ADMIN_ROUTES.PAYROLL}
          className={CARD_INTERACTION_CLASS}
          aria-label="View Pending Payroll Slips"
        >
          <StatCard
            label="Pending Payroll Slips"
            value={pendingPayrollQuery.data?.pagination.total ?? 0}
            helper="Awaiting payment confirmation"
            icon={Wallet}
            tone="amber"
            isLoading={pendingPayrollQuery.isLoading}
          />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
                Bed Status Summary
              </h2>
              <p className="mt-0.5 text-[12px] text-[#5B6670]">
                Live breakdown across all registered wards and beds.
              </p>
            </div>
            <Link
              href={SUPER_ADMIN_ROUTES.WARDS_BEDS}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F5E5B] hover:underline"
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-[168px] w-full shrink-0 sm:w-[168px]">
              {bedsQuery.isLoading ? (
                <div className="mx-auto h-[148px] w-[148px] animate-pulse rounded-full border-[18px] border-[#EFEFED]" />
              ) : bedSummary.total === 0 ? (
                <div className="mx-auto flex h-[148px] w-[148px] flex-col items-center justify-center rounded-full border-[14px] border-[#F2F2EF] text-center">
                  <span className="font-heading text-[20px] font-semibold text-[#6B7280]">
                    0
                  </span>
                  <span className="text-[11px] text-[#6B7280]">Total Beds</span>
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={activeBedChartData}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={74}
                        paddingAngle={activeBedChartData.length > 1 ? 3 : 0}
                        stroke="none"
                        animationDuration={450}
                        onClick={(_data, index) => {
                          const target = activeBedChartData[index];
                          if (target) setSelectedBedStatus(target.status);
                        }}
                        className="cursor-pointer outline-none"
                      >
                        {activeBedChartData.map((entry) => (
                          <Cell key={entry.status} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={<MinimalChartTooltip unit="beds" />}
                        wrapperStyle={{ outline: "none", zIndex: 10 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-heading text-[22px] font-semibold leading-none tabular-nums text-[#111827]">
                      {availableRate}%
                    </span>
                    <span className="mt-1 text-[10.5px] font-medium text-[#6B7280]">
                      Available
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="grid flex-1 grid-cols-2 gap-3">
              {bedChartData.map((item) => (
                <button
                  key={item.status}
                  type="button"
                  onClick={() => setSelectedBedStatus(item.status)}
                  className="rounded-[8px] border border-[#EFEFED] bg-[#FAFAF8] p-3.5 text-left transition-colors hover:border-[#C9DAD7] hover:bg-white focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F5E5B]/20"
                  aria-label={`View ${item.label.toLowerCase()} beds`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge value={item.status} label={item.label} />
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2.5 font-heading text-[24px] font-semibold tabular-nums text-[#111827]">
                    {bedsQuery.isLoading ? "—" : item.count}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
                Lab Orders Summary
              </h2>
              <p className="mt-0.5 text-[12px] text-[#5B6670]">
                Current status counts across laboratory diagnostic orders.
              </p>
            </div>
            <Link
              href={SUPER_ADMIN_ROUTES.LAB_ORDERS}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F5E5B] hover:underline"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 h-[132px] w-full">
            {labSummaryQuery.isLoading ? (
              <div className="flex h-full flex-col justify-center gap-3">
                <div className="h-5 w-4/5 animate-pulse rounded bg-[#EFEFED]" />
                <div className="h-5 w-3/5 animate-pulse rounded bg-[#EFEFED]" />
                <div className="h-5 w-2/3 animate-pulse rounded bg-[#EFEFED]" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={labChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 18, left: 0, bottom: 4 }}
                  barSize={18}
                >
                  <CartesianGrid
                    horizontal={false}
                    stroke="#EFEFED"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: "#6B7280", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={108}
                    tick={{ fill: "#374151", fontSize: 12, fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "#F7F7F5" }}
                    content={<MinimalChartTooltip unit="orders" />}
                    wrapperStyle={{ outline: "none" }}
                  />
                  <Bar
                    dataKey="count"
                    radius={[0, 6, 6, 0]}
                    animationDuration={450}
                  >
                    {labChartData.map((entry) => (
                      <Cell key={entry.label} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                label: "Pending",
                value: labSummary.PENDING,
                tone: "PENDING",
              },
              {
                label: "Sample Collected",
                value: labSummary.SAMPLE_COLLECTED,
                tone: "SAMPLE_COLLECTED",
              },
              {
                label: "Completed",
                value: labSummary.COMPLETED,
                tone: "COMPLETED",
              },
            ].map((item) => (
              <Link
                key={item.label}
                href={SUPER_ADMIN_ROUTES.LAB_ORDERS}
                className="rounded-[8px] border border-[#EFEFED] bg-[#FAFAF8] px-3.5 py-2.5 transition-colors hover:border-[#C9DAD7] hover:bg-white focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F5E5B]/20"
              >
                <StatusBadge value={item.tone} label={item.label} />
                <p className="mt-1.5 font-heading text-[20px] font-semibold tabular-nums text-[#111827]">
                  {labSummaryQuery.isLoading ? "—" : item.value}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-[16px] font-semibold text-[#111827]">
              Hospital Departments
            </h2>
            <Link
              href={SUPER_ADMIN_ROUTES.DEPARTMENTS}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F5E5B] hover:underline"
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#EFEFED]">
            {departmentsQuery.isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-11 animate-pulse py-2">
                  <div className="h-4 w-2/3 rounded bg-[#EFEFED]" />
                </div>
              ))
            ) : departmentsPreview.length === 0 ? (
              <p className="py-6 text-center text-[12.5px] text-[#6B7280]">
                No departments configured yet.
              </p>
            ) : (
              departmentsPreview.map((dept) => {
                const count = dept._count?.staff ?? 0;
                const widthPct =
                  maxDeptStaff > 0 ? Math.max((count / maxDeptStaff) * 100, 0) : 0;

                return (
                  <Link
                    key={dept.id}
                    href={SUPER_ADMIN_ROUTES.DEPARTMENTS}
                    className="-mx-2 flex items-center justify-between gap-4 rounded-[8px] px-2 py-3 transition-colors hover:bg-[#FAFBF9]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#111827]">
                        {dept.department_name}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2.5">
                        <span className="shrink-0 text-[11px] font-medium text-[#6B7280]">
                          {dept.department_code}
                        </span>
                        <div className="h-[4px] w-full max-w-[140px] overflow-hidden rounded-full bg-[#EBF5F4]">
                          <div
                            className="h-full rounded-full bg-[#0F5E5B]/75 transition-all duration-300"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 text-[12px] font-medium tabular-nums text-[#5B6670]">
                      {count} staff
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </section>

        <section className="rounded-[10px] border border-[#E6E7E4] bg-white p-6 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-heading text-[16px] font-semibold text-[#111827]">
              <ClipboardList className="h-4 w-4 text-[#0F5E5B]" aria-hidden="true" />
              Recent Audit Activity
            </h2>
            <Link
              href={SUPER_ADMIN_ROUTES.AUDIT_LOGS}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F5E5B] hover:underline"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#EFEFED]">
            {auditQuery.isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse py-2">
                  <div className="h-4 w-3/4 rounded bg-[#EFEFED]" />
                </div>
              ))
            ) : (auditQuery.data?.logs ?? []).length === 0 ? (
              <p className="py-6 text-center text-[12.5px] text-[#6B7280]">
                No audit activity recorded yet.
              </p>
            ) : (
              (auditQuery.data?.logs ?? []).map((log) => (
                <Link
                  key={log.id}
                  href={SUPER_ADMIN_ROUTES.AUDIT_LOGS}
                  className="-mx-2 flex items-center justify-between gap-3 rounded-[8px] px-2 py-3 transition-colors hover:bg-[#FAFBF9]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[#111827]">
                      {humanizeEnum(log.action)}
                    </p>
                    <p className="truncate text-[11.5px] text-[#6B7280]">
                      {log.users?.username ?? "System"} · {humanizeEnum(log.entity_type)}
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-[11.5px] text-[#6B7280]">
                    {formatDateTime(log.created_at)}
                  </span>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>

      <Modal
        open={selectedBedStatus !== null}
        onClose={() => setSelectedBedStatus(null)}
        title={
          selectedBedStatus && selectedBedStatus !== "ALL"
            ? `${humanizeEnum(selectedBedStatus)} Beds`
            : "All Hospital Beds"
        }
        description="Live bed details from registered wards and floors."
        size="xl"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: "ALL", label: "All", count: bedSummary.total },
                  {
                    key: "AVAILABLE",
                    label: "Available",
                    count: bedSummary.AVAILABLE,
                  },
                  {
                    key: "OCCUPIED",
                    label: "Occupied",
                    count: bedSummary.OCCUPIED,
                  },
                  {
                    key: "CLEANING",
                    label: "Cleaning",
                    count: bedSummary.CLEANING,
                  },
                  {
                    key: "MAINTENANCE",
                    label: "Maintenance",
                    count: bedSummary.MAINTENANCE,
                  },
                ] as const
              ).map((tab) => {
                const active = selectedBedStatus === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSelectedBedStatus(tab.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                      active
                        ? "border-[#0F5E5B] bg-[#EBF5F4] text-[#0F4C4A]"
                        : "border-[#E6E7E4] bg-white text-[#5B6670] hover:bg-[#F7F7F5]"
                    }`}
                  >
                    {tab.label}
                    <span className="tabular-nums opacity-80">{tab.count}</span>
                  </button>
                );
              })}
            </div>

            <Link
              href={SUPER_ADMIN_ROUTES.WARDS_BEDS}
              onClick={() => setSelectedBedStatus(null)}
            >
              <Button variant="outlineTeal" className="h-[34px] px-3 text-[12px]">
                Manage in Wards & Beds
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </div>

          <DataTable
            columns={BED_DETAIL_COLUMNS}
            data={filteredModalBeds}
            getRowKey={(bed) => bed.id}
            isLoading={bedsQuery.isLoading}
            emptyState={
              <EmptyState
                icon={BedDouble}
                title="No beds in this status"
                description="There are currently no registered beds matching the selected status."
              />
            }
          />
        </div>
      </Modal>
    </div>
  );
}
