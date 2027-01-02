"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileUp,
  FlaskConical,
  Plus,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import {
  useLabOrderDetail,
  useLabOrders,
  useUpdateLabStatus,
  useUploadLabReport,
} from "@/features/lab/hooks/useLabOrders";
import {
  uploadLabReportSchema,
  type UploadLabReportFormValues,
} from "@/features/lab/schemas/lab.schemas";
import type { LabOrder, LabOrderStatus } from "@/features/lab/types/lab.types";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { Pagination } from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/FeedbackStates";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Select } from "@/components/shared/Select";
import { Modal } from "@/components/shared/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { formatCurrency, formatDateTime, humanizeEnum } from "@/lib/formatters";
import { extractApiError } from "@/services/api/error";

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "SAMPLE_COLLECTED", label: "Sample Collected" },
  { value: "COMPLETED", label: "Completed" },
];

const LAB_CATEGORY_OPTIONS = [
  { value: "Pathology", label: "Pathology" },
  { value: "Biochemistry", label: "Biochemistry" },
  { value: "Hematology", label: "Hematology" },
  { value: "Microbiology", label: "Microbiology" },
  { value: "Radiology", label: "Radiology" },
];

function UploadReportForm({
  order,
  onSave,
  onCancel,
}: {
  order: LabOrder;
  onSave: (url: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UploadLabReportFormValues>({
    resolver: zodResolver(uploadLabReportSchema),
    defaultValues: {
      report_pdf_url: order.report_pdf_url ?? "",
    },
  });

  const onSubmit = async (values: UploadLabReportFormValues) => {
    setServerError(null);
    try {
      await onSave(values.report_pdf_url.trim());
    } catch (err) {
      setServerError(extractApiError(err, "Unable to upload report.").message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {serverError && <Alert variant="error">{serverError}</Alert>}
      <p className="text-[12.5px] text-[#5B6670]">
        Uploading a report link for{" "}
        <span className="font-semibold text-[#111827]">{order.test_name}</span> will
        automatically mark this lab order as Completed.
      </p>
      <Input
        id="report_pdf_url"
        type="url"
        label="Report PDF URL"
        placeholder="https://example.com/reports/test-report.pdf"
        error={errors.report_pdf_url?.message}
        {...register("report_pdf_url")}
      />
      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Upload & Complete
        </Button>
      </div>
    </form>
  );
}

function CreateLabOrderModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [testName, setTestName] = useState("");
  const [category, setCategory] = useState("Pathology");
  const [price, setPrice] = useState("");

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Lab Order"
      description="Enter diagnostic test details to create a new laboratory order."
      size="md"
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-[8px] border border-[#F2DCAB] bg-[#FFF8EB] px-3.5 py-2.5 text-[12px] font-medium text-[#9A6008]">
          Patient and visit selection workflow is pending confirmation.
        </div>

        <Input
          id="create_lab_test_name"
          label="Test Name"
          placeholder="e.g. Complete Blood Count (CBC)"
          value={testName}
          onChange={(e) => setTestName(e.target.value)}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            id="create_lab_category"
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={LAB_CATEGORY_OPTIONS}
          />
          <Input
            id="create_lab_price"
            type="number"
            min="0"
            step="0.01"
            label="Price (₹)"
            placeholder="e.g. 450"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled title="Patient and visit selection is required before submission.">
            Create Lab Order
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function LabOrderDetailContent({ orderId }: { orderId: string }) {
  const { data: order, isLoading, isError, error, refetch } = useLabOrderDetail(orderId);

  if (isLoading) {
    return <div className="h-48 animate-pulse rounded-[8px] bg-[#F4F4F2]" />;
  }

  if (isError || !order) {
    return (
      <ErrorState
        message={extractApiError(error, "Unable to load lab order details.").message}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 rounded-[8px] border border-[#E6E7E4] bg-[#FAFAF8] p-4 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Test Name
          </p>
          <p className="mt-1 text-[14px] font-semibold text-[#111827]">
            {order.test_name}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Status
          </p>
          <div className="mt-1">
            <StatusBadge value={order.status} />
          </div>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Category
          </p>
          <p className="mt-1 text-[13.5px] font-medium text-[#374151]">
            {order.category}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Price
          </p>
          <p className="mt-1 text-[13.5px] font-semibold tabular-nums text-[#111827]">
            {formatCurrency(order.price)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[8px] border border-[#E6E7E4] bg-white p-4">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#0F5E5B]">
            Patient Information
          </h3>
          {order.patients ? (
            <div className="mt-3 flex flex-col gap-2 text-[12.5px]">
              <p>
                <span className="text-[#6B7280]">Name:</span>{" "}
                <span className="font-semibold text-[#111827]">
                  {order.patients.full_name}
                </span>
              </p>
              <p>
                <span className="text-[#6B7280]">UHID:</span>{" "}
                <span className="font-medium text-[#374151]">{order.patients.uhid}</span>
              </p>
              <p>
                <span className="text-[#6B7280]">Age / Gender:</span>{" "}
                <span className="font-medium text-[#374151]">
                  {order.patients.age ?? "—"} / {humanizeEnum(order.patients.gender)}
                </span>
              </p>
              <p>
                <span className="text-[#6B7280]">Phone:</span>{" "}
                <span className="font-medium text-[#374151]">
                  {order.patients.phone || "—"}
                </span>
              </p>
            </div>
          ) : (
            <p className="mt-2 text-[12.5px] text-[#6B7280]">
              Patient details not available.
            </p>
          )}
        </div>

        <div className="rounded-[8px] border border-[#E6E7E4] bg-white p-4">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#0F5E5B]">
            Visit Information
          </h3>
          {order.visits_admissions ? (
            <div className="mt-3 flex flex-col gap-2 text-[12.5px]">
              <p>
                <span className="text-[#6B7280]">Token / Adm No.:</span>{" "}
                <span className="font-semibold text-[#111827]">
                  {order.visits_admissions.token_or_adm_no || "—"}
                </span>
              </p>
              <p>
                <span className="text-[#6B7280]">Visit Type:</span>{" "}
                <span className="font-medium text-[#374151]">
                  {humanizeEnum(order.visits_admissions.visit_type)}
                </span>
              </p>
              <p>
                <span className="text-[#6B7280]">Visit Status:</span>{" "}
                <StatusBadge value={order.visits_admissions.status} />
              </p>
            </div>
          ) : (
            <p className="mt-2 text-[12.5px] text-[#6B7280]">
              Visit details not available.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEFED] pt-4 text-[12.5px]">
        <span className="text-[#5B6670]">
          Completed On:{" "}
          <span className="font-medium text-[#111827]">
            {order.completed_at ? formatDateTime(order.completed_at) : "Pending"}
          </span>
        </span>
        {order.report_pdf_url && (
          <a
            href={order.report_pdf_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[#0F5E5B] hover:underline"
          >
            Open Report PDF
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}

export function LabOrdersView() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<LabOrderStatus | "">("");
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [uploadTarget, setUploadTarget] = useState<LabOrder | null>(null);

  const { data, isLoading, isError, error, refetch } = useLabOrders({
    page,
    limit: 20,
    search,
    category,
    status,
  });

  const updateStatusMutation = useUpdateLabStatus();
  const uploadReportMutation = useUploadLabReport();

  const handleStatusStep = async (
    order: LabOrder,
    nextStatus: "SAMPLE_COLLECTED" | "COMPLETED"
  ) => {
    try {
      await updateStatusMutation.mutateAsync({ id: order.id, status: nextStatus });
      toast.success(`Order updated to ${humanizeEnum(nextStatus)}.`);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to update order status.").message);
    }
  };

  const columns: DataTableColumn<LabOrder>[] = [
    {
      key: "test",
      header: "Test Name",
      render: (order) => (
        <div>
          <p className="font-semibold text-[#111827]">{order.test_name}</p>
          <p className="text-[11.5px] text-[#6B7280]">{order.category}</p>
        </div>
      ),
    },
    {
      key: "patient",
      header: "Patient",
      render: (order) =>
        order.patients ? (
          <div>
            <p className="font-medium text-[#111827]">{order.patients.full_name}</p>
            <p className="text-[11.5px] text-[#6B7280]">{order.patients.uhid}</p>
          </div>
        ) : (
          <span className="text-[#9CA3AF]">—</span>
        ),
    },
    {
      key: "visit",
      header: "Visit",
      render: (order) =>
        order.visits_admissions ? (
          <div>
            <p className="font-medium text-[#374151]">
              {order.visits_admissions.token_or_adm_no ?? "—"}
            </p>
            <p className="text-[11.5px] text-[#6B7280]">
              {humanizeEnum(order.visits_admissions.visit_type)}
            </p>
          </div>
        ) : (
          <span className="text-[#9CA3AF]">—</span>
        ),
    },
    {
      key: "price",
      header: "Price",
      render: (order) => (
        <span className="font-medium tabular-nums text-[#111827]">
          {formatCurrency(order.price)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (order) => <StatusBadge value={order.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      render: (order) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          {order.status === "PENDING" && (
            <button
              type="button"
              onClick={() => void handleStatusStep(order, "SAMPLE_COLLECTED")}
              className="inline-flex h-8 items-center rounded-[7px] border border-[#C7DCFD] bg-[#EFF6FF] px-2.5 text-[11.5px] font-semibold text-[#1D4ED8] hover:bg-[#E0ECFF]"
            >
              Sample Collected
            </button>
          )}
          {order.status === "SAMPLE_COLLECTED" && (
            <button
              type="button"
              onClick={() => void handleStatusStep(order, "COMPLETED")}
              className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#C4E3DC] bg-[#EEF9F6] px-2.5 text-[11.5px] font-semibold text-[#0F6E56] hover:bg-[#DEF3EC]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Complete
            </button>
          )}
          <button
            type="button"
            onClick={() => setUploadTarget(order)}
            title="Upload lab report"
            aria-label={`Upload report for ${order.test_name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#E6E7E4] bg-white text-[#374151] hover:bg-[#F4F4F2]"
          >
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDetailId(order.id)}
            aria-label={`View ${order.test_name} details`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#D2E6E4] bg-[#EBF5F4] text-[#0F5E5B] hover:bg-[#DCECEB]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Lab Orders"
        description="Track diagnostic laboratory orders, sample status, and uploaded report links."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Lab Order
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-[10px] border border-[#E6E7E4] bg-white p-4 shadow-[0_1px_3px_rgba(17,24,39,0.032)] sm:grid-cols-3">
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
            placeholder="Search test name or category..."
            className="h-[40px] w-full rounded-[8px] border border-[#D1D5DB] bg-white pl-9 pr-3 text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F5E5B] focus:outline-none focus:ring-3 focus:ring-[#0F5E5B]/15"
          />
        </div>
        <input
          type="text"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by category (e.g. Pathology)"
          className="h-[40px] w-full rounded-[8px] border border-[#D1D5DB] bg-white px-3 text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F5E5B] focus:outline-none focus:ring-3 focus:ring-[#0F5E5B]/15"
        />
        <Select
          aria-label="Filter by order status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as LabOrderStatus | "");
            setPage(1);
          }}
          options={STATUS_FILTER_OPTIONS}
        />
      </div>

      {isError ? (
        <ErrorState
          message={extractApiError(error, "Unable to fetch lab orders.").message}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={data?.orders ?? []}
          getRowKey={(row) => row.id}
          isLoading={isLoading}
          footer={
            data?.pagination ? (
              <Pagination
                pagination={data.pagination}
                onPageChange={setPage}
                itemLabel="lab orders"
              />
            ) : undefined
          }
          emptyState={
            <EmptyState
              icon={FlaskConical}
              title="No lab orders found"
              description="No laboratory orders match your current search or filter criteria."
            />
          }
        />
      )}

      <CreateLabOrderModal open={createOpen} onClose={() => setCreateOpen(false)} />

      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title="Lab Order Details"
        description="Diagnostic test details, linked patient information, and visit summary."
        size="lg"
      >
        {detailId && <LabOrderDetailContent orderId={detailId} />}
      </Modal>

      <Modal
        open={Boolean(uploadTarget)}
        onClose={() => setUploadTarget(null)}
        title="Upload Lab Report"
        description="Attach the finalized report PDF link to complete this order."
        size="md"
      >
        {uploadTarget && (
          <UploadReportForm
            key={uploadTarget.id}
            order={uploadTarget}
            onSave={async (url) => {
              await uploadReportMutation.mutateAsync({
                id: uploadTarget.id,
                report_pdf_url: url,
              });
              toast.success("Lab report uploaded and order marked completed.");
              setUploadTarget(null);
            }}
            onCancel={() => setUploadTarget(null)}
          />
        )}
      </Modal>
    </div>
  );
}
