import type { PaginationMeta } from "@/types/pagination";

export type LabOrderStatus = "PENDING" | "SAMPLE_COLLECTED" | "COMPLETED";

export interface LabOrderPatient {
  id: string;
  uhid: string;
  full_name: string;
  age?: number | null;
  gender?: string | null;
  phone?: string | null;
}

export interface LabOrderVisit {
  id: string;
  visit_type?: string | null;
  token_or_adm_no?: string | null;
  status?: string | null;
}

export interface LabOrder {
  id: string;
  visit_id: string;
  patient_id: string;
  test_name: string;
  category: string;
  price: string;
  status: LabOrderStatus;
  report_pdf_url: string | null;
  uploaded_by: string | null;
  completed_at: string | null;
  patients?: LabOrderPatient | null;
  visits_admissions?: LabOrderVisit | null;
}

export interface LabOrderListResponse {
  orders: LabOrder[];
  pagination: PaginationMeta;
}

export interface LabOrderFilters {
  page?: number;
  limit?: number;
  status?: LabOrderStatus | "";
  category?: string;
  search?: string;
}
