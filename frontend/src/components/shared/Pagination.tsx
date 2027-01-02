"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@/types/pagination";
import { Button } from "@/components/ui/Button";

interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

export function Pagination({
  pagination,
  onPageChange,
  itemLabel = "records",
}: PaginationProps) {
  const { page, limit, total, totalPages } = pagination;
  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  const safeTotalPages = Math.max(totalPages, 1);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EFEFED] px-5 py-3.5 sm:flex-row">
      <p className="text-[12px] text-[#5B6670]">
        Showing <span className="font-semibold text-[#111827]">{start}</span> to{" "}
        <span className="font-semibold text-[#111827]">{end}</span> of{" "}
        <span className="font-semibold text-[#111827]">{total}</span> {itemLabel}
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          className="h-[34px] px-3 text-[12px]"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </Button>
        <span className="px-2 text-[12px] font-medium text-[#374151]">
          Page {page} of {safeTotalPages}
        </span>
        <Button
          variant="secondary"
          className="h-[34px] px-3 text-[12px]"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
