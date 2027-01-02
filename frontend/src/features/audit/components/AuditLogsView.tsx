"use client";

import { useState } from "react";
import { ClipboardList, Eye, RotateCcw } from "lucide-react";
import {
  useAuditLogDetail,
  useAuditLogs,
} from "@/features/audit/hooks/useAuditLogs";
import { useUsers } from "@/features/users/hooks/useUsers";
import type { AuditLogEntry } from "@/features/audit/types/audit.types";
import { ROLE_LABELS } from "@/constants/roles";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { Pagination } from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Select } from "@/components/shared/Select";
import { Modal } from "@/components/shared/Modal";
import { Button } from "@/components/ui/Button";
import { formatDateTime, humanizeEnum } from "@/lib/formatters";
import { extractApiError } from "@/services/api/error";

const ENTITY_TYPE_OPTIONS = [
  { value: "", label: "All Modules" },
  { value: "departments", label: "Departments" },
  { value: "floors", label: "Floors" },
  { value: "wards_beds", label: "Wards & Beds" },
  { value: "users", label: "Users" },
  { value: "staff", label: "Staff" },
  { value: "payroll_records", label: "Payroll" },
  { value: "lab_orders", label: "Lab Orders" },
];

function JsonPanel({
  title,
  value,
}: {
  title: string;
  value: Record<string, unknown> | null;
}) {
  return (
    <div className="rounded-[8px] border border-[#E6E7E4] bg-[#FAFAF8] p-4">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5B6670]">
        {title}
      </p>
      {value && Object.keys(value).length > 0 ? (
        <pre className="max-h-[240px] overflow-auto rounded-[6px] bg-white p-3 text-[11.5px] leading-[17px] text-[#1F2937]">
          {JSON.stringify(value, null, 2)}
        </pre>
      ) : (
        <p className="text-[12px] text-[#6B7280]">No recorded values.</p>
      )}
    </div>
  );
}

function AuditDetailContent({ logId }: { logId: string }) {
  const { data: log, isLoading, isError, error, refetch } = useAuditLogDetail(logId);

  if (isLoading) {
    return <div className="h-52 animate-pulse rounded-[8px] bg-[#F4F4F2]" />;
  }

  if (isError || !log) {
    return (
      <ErrorState
        message={extractApiError(error, "Unable to load activity details.").message}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 rounded-[8px] border border-[#E6E7E4] bg-white p-4 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Activity
          </p>
          <p className="mt-1 text-[13.5px] font-semibold text-[#111827]">
            {humanizeEnum(log.action)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Module
          </p>
          <p className="mt-1 text-[13.5px] font-medium text-[#374151]">
            {humanizeEnum(log.entity_type)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Performed By
          </p>
          <p className="mt-1 text-[13.5px] font-medium text-[#111827]">
            {log.users ? `${log.users.username} (${log.users.email})` : "System"}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Role
          </p>
          <div className="mt-1">
            {log.users?.role ? (
              <StatusBadge
                value={log.users.role}
                label={
                  ROLE_LABELS[log.users.role as keyof typeof ROLE_LABELS] ??
                  log.users.role
                }
              />
            ) : (
              <span className="text-[12.5px] text-[#6B7280]">—</span>
            )}
          </div>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Timestamp
          </p>
          <p className="mt-1 text-[13px] text-[#374151]">
            {formatDateTime(log.created_at)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            IP Address
          </p>
          <p className="mt-1 text-[13px] text-[#374151]">{log.ip_address || "—"}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <JsonPanel title="Previous Values" value={log.old_values} />
        <JsonPanel title="Updated Values" value={log.new_values} />
      </div>
    </div>
  );
}

export function AuditLogsView() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [entityId, setEntityId] = useState("");
  const [actorUserId, setActorUserId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: users = [] } = useUsers();
  const actorUserOptions = [
    { value: "", label: "All Users" },
    ...users.map((user) => ({
      value: user.id,
      label: `${user.username} (${ROLE_LABELS[user.role]})`,
    })),
  ];

  const dateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);

  const { data, isLoading, isError, error, refetch } = useAuditLogs({
    page,
    limit: 20,
    action,
    entity_type: entityType,
    entity_id: entityId,
    actor_user_id: actorUserId || undefined,
    from_date: dateRangeInvalid ? undefined : fromDate || undefined,
    to_date: dateRangeInvalid ? undefined : toDate || undefined,
  });

  const handleResetFilters = () => {
    setAction("");
    setEntityType("");
    setEntityId("");
    setActorUserId("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const columns: DataTableColumn<AuditLogEntry>[] = [
    {
      key: "time",
      header: "Timestamp",
      render: (log) => (
        <span className="whitespace-nowrap text-[12px] text-[#374151]">
          {formatDateTime(log.created_at)}
        </span>
      ),
    },
    {
      key: "actor",
      header: "Performed By",
      render: (log) =>
        log.users ? (
          <div>
            <p className="font-semibold text-[#111827]">{log.users.username}</p>
            <p className="text-[11.5px] text-[#6B7280]">
              {ROLE_LABELS[log.users.role as keyof typeof ROLE_LABELS] ?? log.users.role}
            </p>
          </div>
        ) : (
          <span className="text-[#6B7280]">System</span>
        ),
    },
    {
      key: "action",
      header: "Activity",
      render: (log) => <StatusBadge value={log.action} tone="teal" />,
    },
    {
      key: "entity",
      header: "Module",
      render: (log) => (
        <span className="font-medium text-[#374151]">
          {humanizeEnum(log.entity_type)}
        </span>
      ),
    },
    {
      key: "ip",
      header: "IP Address",
      render: (log) => (
        <span className="text-[12px] text-[#5B6670]">{log.ip_address || "—"}</span>
      ),
    },
    {
      key: "actions",
      header: "Details",
      headerClassName: "text-right",
      className: "text-right",
      render: (log) => (
        <button
          type="button"
          onClick={() => setSelectedId(log.id)}
          aria-label={`View activity details for ${humanizeEnum(log.action)}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#D2E6E4] bg-[#EBF5F4] text-[#0F5E5B] hover:bg-[#DCECEB]"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        description="Read-only record of administrative actions and system changes."
        actions={
          <Button variant="secondary" onClick={handleResetFilters}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Filters
          </Button>
        }
      />

      <div className="mb-4 rounded-[10px] border border-[#E6E7E4] bg-white p-4 shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            placeholder="Action (e.g. UPDATE_FLOOR)"
            aria-label="Filter by action"
            className="h-[40px] w-full rounded-[8px] border border-[#D1D5DB] bg-white px-3 text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F5E5B] focus:outline-none focus:ring-3 focus:ring-[#0F5E5B]/15"
          />
          <Select
            aria-label="Filter by module"
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
            options={ENTITY_TYPE_OPTIONS}
          />
          <Select
            aria-label="Filter by actor user"
            value={actorUserId}
            onChange={(e) => {
              setActorUserId(e.target.value);
              setPage(1);
            }}
            options={actorUserOptions}
          />
          <input
            type="text"
            value={entityId}
            onChange={(e) => {
              setEntityId(e.target.value);
              setPage(1);
            }}
            placeholder="Entity ID"
            aria-label="Filter by Entity ID"
            className="h-[40px] w-full rounded-[8px] border border-[#D1D5DB] bg-white px-3 text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F5E5B] focus:outline-none focus:ring-3 focus:ring-[#0F5E5B]/15"
          />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="h-[40px] w-full rounded-[8px] border border-[#D1D5DB] bg-white px-3 text-[12.5px] text-[#111827] focus:border-[#0F5E5B] focus:outline-none focus:ring-3 focus:ring-[#0F5E5B]/15"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="h-[40px] w-full rounded-[8px] border border-[#D1D5DB] bg-white px-3 text-[12.5px] text-[#111827] focus:border-[#0F5E5B] focus:outline-none focus:ring-3 focus:ring-[#0F5E5B]/15"
          />
        </div>
        {dateRangeInvalid && (
          <p role="alert" className="mt-2 text-[11.5px] font-medium text-[#B42318]">
            Start date cannot be later than end date.
          </p>
        )}
      </div>

      {isError ? (
        <ErrorState
          message={extractApiError(error, "Unable to fetch audit logs.").message}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={data?.logs ?? []}
          getRowKey={(row) => row.id}
          isLoading={isLoading}
          footer={
            data?.pagination ? (
              <Pagination
                pagination={data.pagination}
                onPageChange={setPage}
                itemLabel="audit entries"
              />
            ) : undefined
          }
          emptyState={
            <EmptyState
              icon={ClipboardList}
              title="No audit activity found"
              description="No audit entries match your current filter selection."
            />
          }
        />
      )}

      <Modal
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title="Audit Activity Details"
        description="Recorded actor, module metadata, and change snapshot."
        size="lg"
      >
        {selectedId && <AuditDetailContent logId={selectedId} />}
      </Modal>
    </div>
  );
}
