"use client";

import { useState } from "react";
import { Building2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  useCreateDepartment,
  useDeleteDepartment,
  useDepartments,
  useUpdateDepartment,
} from "@/features/departments/hooks/useDepartments";
import type { Department } from "@/features/departments/types/department.types";
import type { DepartmentFormValues } from "@/features/departments/schemas/department.schemas";
import { DepartmentForm } from "@/features/departments/components/DepartmentForm";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates";
import { Modal } from "@/components/shared/Modal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { extractApiError } from "@/services/api/error";

export function DepartmentsView() {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState<Department | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data: departments = [], isLoading, isError, error, refetch } = useDepartments({
    search,
  });
  const createMutation = useCreateDepartment();
  const updateMutation = useUpdateDepartment();
  const deleteMutation = useDeleteDepartment();

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (dept: Department) => {
    setEditing(dept);
    setModalOpen(true);
  };

  const handleSave = async (values: DepartmentFormValues) => {
    const headStaffId = values.head_staff_id?.trim() || null;
    if (editing) {
      const previousHeadStaffId =
        editing.head_staff_id ?? editing.head_staff?.id ?? null;
      await updateMutation.mutateAsync({
        id: editing.id,
        payload: {
          department_code: values.department_code,
          department_name: values.department_name,
          description: values.description ? values.description : null,
          ...(headStaffId !== previousHeadStaffId
            ? { head_staff_id: headStaffId }
            : {}),
        },
      });
      toast.success("Department updated successfully.");
    } else {
      await createMutation.mutateAsync({
        department_code: values.department_code,
        department_name: values.department_name,
        ...(values.description ? { description: values.description } : {}),
        ...(headStaffId ? { head_staff_id: headStaffId } : {}),
      });
      toast.success("Department created successfully.");
    }
    setModalOpen(false);
    setEditing(null);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleting.id);
      toast.success("Department deleted successfully.");
      setDeleting(null);
    } catch (err) {
      setDeleteError(extractApiError(err, "Unable to delete department.").message);
    }
  };

  const columns: DataTableColumn<Department>[] = [
    {
      key: "code",
      header: "Code",
      render: (dept) => (
        <span className="inline-flex rounded-[6px] border border-[#D2E6E4] bg-[#EBF5F4] px-2 py-0.5 text-[11.5px] font-semibold text-[#0F5E5B]">
          {dept.department_code}
        </span>
      ),
    },
    {
      key: "name",
      header: "Department Name",
      render: (dept) => (
        <span className="font-semibold text-[#111827]">{dept.department_name}</span>
      ),
    },
    {
      key: "description",
      header: "Description",
      render: (dept) => (
        <span className="block max-w-[260px] truncate text-[#5B6670]">
          {dept.description || "—"}
        </span>
      ),
    },
    {
      key: "hod",
      header: "Head of Department (HOD)",
      render: (dept) =>
        dept.head_staff ? (
          <div>
            <p className="font-medium text-[#111827]">
              {dept.head_staff.first_name} {dept.head_staff.last_name}
            </p>
            <p className="text-[11.5px] text-[#6B7280]">
              {dept.head_staff.designation || "—"}
            </p>
          </div>
        ) : (
          <span className="text-[#9CA3AF]">—</span>
        ),
    },
    {
      key: "staff",
      header: "Staff Count",
      render: (dept) => (
        <span className="font-medium tabular-nums text-[#374151]">
          {dept._count?.staff ?? 0}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      render: (dept) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(dept)}
            aria-label={`Edit ${dept.department_name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#E6E7E4] bg-white text-[#374151] transition-colors hover:bg-[#F4F4F2] hover:text-[#111827]"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setDeleting(dept);
            }}
            aria-label={`Delete ${dept.department_name}`}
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
        title="Department Management"
        description="Manage hospital departments, codes, and descriptions across the organization."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Department
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 rounded-[10px] border border-[#E6E7E4] bg-white p-4 shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-[340px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code or department name..."
            className="h-[38px] w-full rounded-[8px] border border-[#D1D5DB] bg-white pl-9 pr-3 text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F5E5B] focus:outline-none focus:ring-3 focus:ring-[#0F5E5B]/15"
          />
        </div>
        <p className="text-[12px] font-medium text-[#5B6670]">
          {isLoading ? "Loading departments..." : `${departments.length} departments`}
        </p>
      </div>

      {isError ? (
        <ErrorState
          message={extractApiError(error, "Unable to fetch departments.").message}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={departments}
          getRowKey={(row) => row.id}
          isLoading={isLoading}
          emptyState={
            <EmptyState
              icon={Building2}
              title="No departments found"
              description={
                search
                  ? "No departments match your search query. Try a different keyword."
                  : "Get started by creating your first hospital department."
              }
              action={
                !search ? (
                  <Button onClick={openCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Department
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
        title={editing ? "Edit Department" : "Add Department"}
        description={
          editing
            ? "Update department details and Head of Department assignment."
            : "Create a new hospital department."
        }
        size="md"
      >
        <DepartmentForm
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
        title="Delete Department"
        description={
          <>
            Are you sure you want to delete{" "}
            <span className="font-semibold text-[#111827]">
              {deleting?.department_name}
            </span>
            ? Departments linked to staff members or patient visits cannot be deleted.
          </>
        }
        confirmLabel="Delete Department"
        isLoading={deleteMutation.isPending}
        error={deleteError}
      />
    </div>
  );
}
