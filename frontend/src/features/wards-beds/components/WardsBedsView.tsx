"use client";

import { useMemo, useState } from "react";
import { BedDouble, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  useCreateWardBed,
  useDeleteWardBed,
  useUpdateWardBed,
  useWardsBeds,
} from "@/features/wards-beds/hooks/useWardsBeds";
import { useFloors } from "@/features/floors/hooks/useFloors";
import {
  BED_STATUSES,
  WARD_TYPES,
  type WardBedFormValues,
} from "@/features/wards-beds/schemas/wardBed.schemas";
import type {
  BedStatus,
  WardBed,
  WardType,
} from "@/features/wards-beds/types/wardBed.types";
import { WardBedForm } from "@/features/wards-beds/components/WardBedForm";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Select } from "@/components/shared/Select";
import { Modal } from "@/components/shared/Modal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { formatCurrency, humanizeEnum } from "@/lib/formatters";
import { extractApiError } from "@/services/api/error";

const WARD_TYPE_FILTERS = [
  { value: "", label: "All Ward Types" },
  ...WARD_TYPES.map((t) => ({ value: t, label: humanizeEnum(t) })),
];

const STATUS_FILTERS = [
  { value: "", label: "All Bed Statuses" },
  ...BED_STATUSES.map((s) => ({ value: s, label: humanizeEnum(s) })),
];

export function WardsBedsView() {
  const [floorFilter, setFloorFilter] = useState("");
  const [wardTypeFilter, setWardTypeFilter] = useState<WardType | "">("");
  const [statusFilter, setStatusFilter] = useState<BedStatus | "">("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WardBed | null>(null);
  const [deleting, setDeleting] = useState<WardBed | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data: floors = [] } = useFloors();
  const {
    data: beds = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useWardsBeds({
    floor_id: floorFilter || undefined,
    ward_type: wardTypeFilter,
    status: statusFilter,
  });

  const createMutation = useCreateWardBed();
  const updateMutation = useUpdateWardBed();
  const deleteMutation = useDeleteWardBed();

  const floorFilterOptions = useMemo(
    () => [
      { value: "", label: "All Floors" },
      ...floors.map((f) => ({
        value: f.id,
        label: `Floor ${f.floor_number} — ${f.floor_name}`,
      })),
    ],
    [floors]
  );

  const statusCounts = useMemo(() => {
    const counts = { AVAILABLE: 0, OCCUPIED: 0, CLEANING: 0, MAINTENANCE: 0 };
    for (const bed of beds) {
      if (bed.status in counts) counts[bed.status] += 1;
    }
    return counts;
  }, [beds]);

  const wardGroupsCount = useMemo(() => {
    const codes = new Set(beds.map((b) => b.ward_code));
    return codes.size;
  }, [beds]);

  const handleSave = async (values: WardBedFormValues) => {
    const payload = {
      floor_id: values.floor_id,
      ward_code: values.ward_code.trim().toUpperCase(),
      ward_name: values.ward_name.trim(),
      ward_type: values.ward_type,
      bed_number: values.bed_number.trim().toUpperCase(),
      charge_per_day: Number(values.charge_per_day),
      status: values.status,
    };
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, payload });
      toast.success("Bed details updated successfully.");
    } else {
      await createMutation.mutateAsync(payload);
      toast.success("Ward / Bed created successfully.");
    }
    setModalOpen(false);
    setEditing(null);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleting.id);
      toast.success("Bed deleted successfully.");
      setDeleting(null);
    } catch (err) {
      setDeleteError(extractApiError(err, "Unable to delete bed.").message);
    }
  };

  const columns: DataTableColumn<WardBed>[] = [
    {
      key: "bed_number",
      header: "Bed No.",
      render: (bed) => (
        <span className="font-semibold tabular-nums text-[#111827]">{bed.bed_number}</span>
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
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      render: (bed) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              setEditing(bed);
              setModalOpen(true);
            }}
            aria-label={`Edit bed ${bed.bed_number}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#E6E7E4] bg-white text-[#374151] transition-colors hover:bg-[#F4F4F2]"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setDeleting(bed);
            }}
            aria-label={`Delete bed ${bed.bed_number}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#EED5D5] bg-[#FEF7F7] text-[#B42318] transition-colors hover:bg-[#FDECEC]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Wards & Beds"
        description="Manage hospital wards, bed assignments, daily charges, and real-time bed status."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Ward / Bed
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "Wards", value: wardGroupsCount, color: "text-[#111827]" },
          { label: "Available", value: statusCounts.AVAILABLE, color: "text-[#0F6E56]" },
          { label: "Occupied", value: statusCounts.OCCUPIED, color: "text-[#1D4ED8]" },
          { label: "Cleaning", value: statusCounts.CLEANING, color: "text-[#9A6008]" },
          {
            label: "Maintenance",
            value: statusCounts.MAINTENANCE,
            color: "text-[#B42318]",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-[10px] border border-[#E6E7E4] bg-white px-4 py-3 shadow-[0_1px_3px_rgba(17,24,39,0.032)]"
          >
            <p className="text-[11px] font-medium text-[#5B6670]">{item.label}</p>
            <p className={`mt-1 font-heading text-[22px] font-semibold tabular-nums ${item.color}`}>
              {isLoading ? "—" : item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-[10px] border border-[#E6E7E4] bg-white p-4 shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:grid-cols-3">
        <Select
          aria-label="Filter by floor"
          value={floorFilter}
          onChange={(e) => setFloorFilter(e.target.value)}
          options={floorFilterOptions}
        />
        <Select
          aria-label="Filter by ward type"
          value={wardTypeFilter}
          onChange={(e) => setWardTypeFilter(e.target.value as WardType | "")}
          options={WARD_TYPE_FILTERS}
        />
        <Select
          aria-label="Filter by bed status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as BedStatus | "")}
          options={STATUS_FILTERS}
        />
      </div>

      {isError ? (
        <ErrorState
          message={extractApiError(error, "Unable to fetch wards and beds.").message}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={beds}
          getRowKey={(row) => row.id}
          isLoading={isLoading}
          emptyState={
            <EmptyState
              icon={BedDouble}
              title="No wards or beds found"
              description={
                floorFilter || wardTypeFilter || statusFilter
                  ? "No beds match your selected filters."
                  : "Add a ward and bed under a hospital floor to begin."
              }
            />
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit Ward & Bed" : "Add Ward & Bed"}
        description="Assign the bed to a floor, ward code, type, daily charge, and status."
        size="md"
      >
        <WardBedForm
          key={editing?.id ?? "create"}
          initialData={editing}
          floors={floors}
          onSubmitValues={handleSave}
          onCancel={() => {
            setModalOpen(false);
            setEditing(null);
          }}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => {
          setDeleting(null);
          setDeleteError(null);
        }}
        onConfirm={handleDelete}
        title="Delete Bed"
        description={
          <>
            Are you sure you want to delete bed{" "}
            <span className="font-semibold text-[#111827]">{deleting?.bed_number}</span>{" "}
            ({deleting?.ward_name})? This action cannot be completed if the bed has any
            linked admission or visit history.
          </>
        }
        confirmLabel="Delete Bed"
        isLoading={deleteMutation.isPending}
        error={deleteError}
      />
    </div>
  );
}
