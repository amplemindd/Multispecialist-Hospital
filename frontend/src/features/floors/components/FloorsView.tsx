"use client";

import { useState } from "react";
import { Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  useCreateFloor,
  useDeleteFloor,
  useFloors,
  useUpdateFloor,
} from "@/features/floors/hooks/useFloors";
import type { Floor, FloorStatus } from "@/features/floors/types/floor.types";
import type { FloorFormValues } from "@/features/floors/schemas/floor.schemas";
import { FloorForm } from "@/features/floors/components/FloorForm";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Select } from "@/components/shared/Select";
import { Modal } from "@/components/shared/Modal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { extractApiError } from "@/services/api/error";

const FILTER_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
] as const;

export function FloorsView() {
  const [statusFilter, setStatusFilter] = useState<FloorStatus | "">("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Floor | null>(null);
  const [deleting, setDeleting] = useState<Floor | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data: floors = [], isLoading, isError, error, refetch } = useFloors({
    status: statusFilter,
  });
  const createMutation = useCreateFloor();
  const updateMutation = useUpdateFloor();
  const deleteMutation = useDeleteFloor();

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (floor: Floor) => {
    setEditing(floor);
    setModalOpen(true);
  };

  const handleSave = async (values: FloorFormValues) => {
    const parsedNumber = Number(values.floor_number);
    const managerStaffId = values.manager_staff_id?.trim() || null;
    if (editing) {
      await updateMutation.mutateAsync({
        id: editing.id,
        payload: {
          floor_number: parsedNumber,
          floor_name: values.floor_name.trim(),
          status: values.status,
          manager_staff_id: managerStaffId,
        },
      });
      toast.success("Floor updated successfully.");
    } else {
      await createMutation.mutateAsync({
        floor_number: parsedNumber,
        floor_name: values.floor_name.trim(),
        status: values.status,
        manager_staff_id: managerStaffId,
      });
      toast.success("Floor created successfully.");
    }
    setModalOpen(false);
    setEditing(null);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleting.id);
      toast.success("Floor deleted successfully.");
      setDeleting(null);
    } catch (err) {
      setDeleteError(extractApiError(err, "Unable to delete floor.").message);
    }
  };

  const columns: DataTableColumn<Floor>[] = [
    {
      key: "number",
      header: "Floor No.",
      render: (floor) => (
        <span className="inline-flex min-w-[44px] justify-center rounded-[6px] border border-[#E6E7E4] bg-[#F7F7F5] px-2 py-0.5 text-[12px] font-semibold tabular-nums text-[#111827]">
          {floor.floor_number}
        </span>
      ),
    },
    {
      key: "name",
      header: "Floor Name",
      render: (floor) => (
        <span className="font-semibold text-[#111827]">{floor.floor_name}</span>
      ),
    },
    {
      key: "manager",
      header: "Floor Manager",
      render: (floor) =>
        floor.manager_staff ? (
          <div>
            <p className="font-medium text-[#111827]">
              {floor.manager_staff.first_name} {floor.manager_staff.last_name}
            </p>
            <p className="text-[11.5px] text-[#6B7280]">
              {floor.manager_staff.designation || "—"}
            </p>
          </div>
        ) : (
          <span className="text-[#9CA3AF]">—</span>
        ),
    },
    {
      key: "beds",
      header: "Wards / Beds",
      render: (floor) => (
        <span className="font-medium tabular-nums text-[#374151]">
          {floor._count?.wards_beds ?? 0}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (floor) => <StatusBadge value={floor.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      render: (floor) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(floor)}
            aria-label={`Edit ${floor.floor_name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#E6E7E4] bg-white text-[#374151] transition-colors hover:bg-[#F4F4F2]"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setDeleting(floor);
            }}
            aria-label={`Delete ${floor.floor_name}`}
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
        title="Floors Management"
        description="Manage hospital floors, numbering, status, and linked wards and beds."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Floor
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 rounded-[10px] border border-[#E6E7E4] bg-white p-4 shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-[220px]">
          <Select
            aria-label="Filter by floor status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as FloorStatus | "")}
            options={FILTER_OPTIONS}
          />
        </div>
        <p className="text-[12px] font-medium text-[#5B6670]">
          {isLoading ? "Loading floors..." : `${floors.length} floors`}
        </p>
      </div>

      {isError ? (
        <ErrorState
          message={extractApiError(error, "Unable to fetch floors.").message}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={floors}
          getRowKey={(row) => row.id}
          isLoading={isLoading}
          emptyState={
            <EmptyState
              icon={Layers}
              title="No floors found"
              description={
                statusFilter
                  ? "No floors match the selected status filter."
                  : "Add your first hospital floor to organize wards and beds."
              }
              action={
                !statusFilter ? (
                  <Button onClick={openCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Floor
                  </Button>
                ) : undefined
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
        title={editing ? "Edit Floor" : "Add Floor"}
        description={
          editing
            ? "Update floor details, status, and floor manager assignment."
            : "Create a new hospital floor record."
        }
        size="md"
      >
        <FloorForm
          key={editing?.id ?? "create"}
          initialData={editing}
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
        title="Delete Floor"
        description={
          <>
            Are you sure you want to delete{" "}
            <span className="font-semibold text-[#111827]">{deleting?.floor_name}</span>?
            Floors with assigned wards or beds cannot be deleted until they are removed or
            reassigned.
          </>
        }
        confirmLabel="Delete Floor"
        isLoading={deleteMutation.isPending}
        error={deleteError}
      />
    </div>
  );
}
