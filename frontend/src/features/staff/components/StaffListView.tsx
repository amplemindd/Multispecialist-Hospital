"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Plus, Search, Users } from "lucide-react";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { useDepartments } from "@/features/departments/hooks/useDepartments";
import { STAFF_ROLES, STAFF_STATUSES } from "@/features/staff/schemas/staff.schemas";
import type {
  StaffListItem,
  StaffRole,
  StaffStatus,
} from "@/features/staff/types/staff.types";
import { ROLE_LABELS } from "@/constants/roles";
import { SUPER_ADMIN_ROUTES } from "@/constants/superAdminRoutes";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { Pagination } from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Select } from "@/components/shared/Select";
import { Button } from "@/components/ui/Button";
import { humanizeEnum } from "@/lib/formatters";
import { extractApiError } from "@/services/api/error";

const ROLE_FILTER_OPTIONS = [
  { value: "", label: "All Roles" },
  ...STAFF_ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] })),
];

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All Statuses" },
  ...STAFF_STATUSES.map((s) => ({ value: s, label: humanizeEnum(s) })),
];

export function StaffListView() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [role, setRole] = useState<StaffRole | "">("");
  const [status, setStatus] = useState<StaffStatus | "">("");

  const { data: departments = [] } = useDepartments();
  const { data, isLoading, isError, error, refetch } = useStaffList({
    page,
    limit: 20,
    search,
    department_id: departmentId || undefined,
    role,
    status,
  });

  const departmentOptions = [
    { value: "", label: "All Departments" },
    ...departments.map((d) => ({ value: d.id, label: d.department_name })),
  ];

  const columns: DataTableColumn<StaffListItem>[] = [
    {
      key: "name",
      header: "Staff Member",
      render: (s) => (
        <div>
          <p className="font-semibold text-[#111827]">
            {s.first_name} {s.last_name}
          </p>
          <p className="text-[11.5px] text-[#6B7280]">{s.employee_code}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (s) =>
        s.users?.role ? (
          <StatusBadge
            value={s.users.role}
            label={ROLE_LABELS[s.users.role as keyof typeof ROLE_LABELS] ?? s.users.role}
          />
        ) : (
          <span className="text-[#9CA3AF]">—</span>
        ),
    },
    {
      key: "designation",
      header: "Designation",
      render: (s) => <span className="text-[#374151]">{s.designation}</span>,
    },
    {
      key: "department",
      header: "Department",
      render: (s) => (
        <span className="text-[#374151]">
          {s.departments?.department_name ?? "—"}
        </span>
      ),
    },
    {
      key: "shift",
      header: "Shift",
      render: (s) => (
        <span className="text-[#5B6670]">{humanizeEnum(s.shift_time)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (s) => <StatusBadge value={s.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      render: (s) => (
        <Link
          href={SUPER_ADMIN_ROUTES.staffDetail(s.id)}
          aria-label={`View ${s.first_name} ${s.last_name}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#D2E6E4] bg-[#EBF5F4] text-[#0F5E5B] transition-colors hover:bg-[#DCECEB]"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Staff & Doctor Management"
        description="Manage employee profiles, departments, shifts, and doctor registration details."
        actions={
          <Link href={SUPER_ADMIN_ROUTES.STAFF_CREATE}>
            <Button>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Register Staff
            </Button>
          </Link>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-[10px] border border-[#E6E7E4] bg-white p-4 shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, code, designation..."
            className="h-[40px] w-full rounded-[8px] border border-[#D1D5DB] bg-white pl-9 pr-3 text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F5E5B] focus:outline-none focus:ring-3 focus:ring-[#0F5E5B]/15"
          />
        </div>
        <Select
          aria-label="Filter by department"
          value={departmentId}
          onChange={(e) => {
            setDepartmentId(e.target.value);
            setPage(1);
          }}
          options={departmentOptions}
        />
        <Select
          aria-label="Filter by role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value as StaffRole | "");
            setPage(1);
          }}
          options={ROLE_FILTER_OPTIONS}
        />
        <Select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as StaffStatus | "");
            setPage(1);
          }}
          options={STATUS_FILTER_OPTIONS}
        />
      </div>

      {isError ? (
        <ErrorState
          message={extractApiError(error, "Unable to fetch staff list.").message}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={data?.staff ?? []}
          getRowKey={(row) => row.id}
          isLoading={isLoading}
          footer={
            data?.pagination ? (
              <Pagination
                pagination={data.pagination}
                onPageChange={setPage}
                itemLabel="staff members"
              />
            ) : undefined
          }
          emptyState={
            <EmptyState
              icon={Users}
              title="No staff members found"
              description="Try adjusting your filters or register a new staff member."
              action={
                <Link href={SUPER_ADMIN_ROUTES.STAFF_CREATE}>
                  <Button>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Register Staff
                  </Button>
                </Link>
              }
            />
          }
        />
      )}
    </div>
  );
}
