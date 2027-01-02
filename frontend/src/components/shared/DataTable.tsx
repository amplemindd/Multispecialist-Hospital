import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  className?: string;
  headerClassName?: string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string;
  isLoading?: boolean;
  skeletonRows?: number;
  emptyState?: ReactNode;
  footer?: ReactNode;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  isLoading = false,
  skeletonRows = 6,
  emptyState,
  footer,
  onRowClick,
}: DataTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-[#E6E7E4] bg-white shadow-[0_1px_3px_rgba(17,24,39,0.032)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E6E7E4] bg-[#FAFAF8]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "whitespace-nowrap px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5B6670]",
                    col.headerClassName
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEFED]">
            {isLoading
              ? Array.from({ length: skeletonRows }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`}>
                    {columns.map((col) => (
                      <td key={col.key} className="px-5 py-3.5">
                        <div className="h-4 w-3/4 animate-pulse rounded bg-[#EFEFED]" />
                      </td>
                    ))}
                  </tr>
                ))
              : data.length === 0
                ? null
                : data.map((row) => (
                    <tr
                      key={getRowKey(row)}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={cn(
                        "transition-colors hover:bg-[#FAFBF9]",
                        onRowClick && "cursor-pointer"
                      )}
                    >
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={cn(
                            "px-5 py-3.5 align-middle text-[13px] text-[#111827]",
                            col.className
                          )}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
          </tbody>
        </table>
      </div>

      {!isLoading && data.length === 0 && emptyState}
      {!isLoading && data.length > 0 && footer}
    </div>
  );
}
