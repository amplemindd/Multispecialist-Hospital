import type { PaginationMeta } from "@/types/pagination";

export type StaffRole =
  | "RECEPTIONIST"
  | "DOCTOR"
  | "FLOOR_STAFF"
  | "LAB_TECH"
  | "BILLING_STAFF";

export type StaffStatus = "ACTIVE" | "ON_LEAVE" | "TERMINATED";
export type StaffGender = "MALE" | "FEMALE" | "OTHER";
export type StaffShiftTime = "MORNING" | "EVENING" | "NIGHT";
export type SalaryType = "FIXED_MONTHLY" | "COMMISSION";

export interface StaffListItem {
  id: string;
  user_id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  department_id: string;
  designation: string;
  qualification?: string | null;
  joining_date?: string | null;
  shift_time?: StaffShiftTime | null;
  is_doctor: boolean;
  status: StaffStatus;
  users?: {
    role: string;
    status: string;
  };
  departments?: {
    id: string;
    department_code: string;
    department_name: string;
  };
}

export interface StaffDetail extends StaffListItem {
  date_of_birth?: string | null;
  gender?: StaffGender | null;
  phone?: string | null;
  emergency_contact?: string | null;
  address?: string | null;
  medical_reg_no?: string | null;
  specialization?: string | null;
  consultation_fee?: string | null;
  opd_room?: string | null;
  salary_type?: SalaryType | null;
  base_salary?: string | null;
  consultation_share?: string | null;
  users?: {
    id: string;
    username: string;
    email: string;
    role: string;
    status: string;
  };
}

export interface StaffListResponse {
  staff: StaffListItem[];
  pagination: PaginationMeta;
}

export interface StaffFilters {
  page?: number;
  limit?: number;
  search?: string;
  department_id?: string;
  role?: StaffRole | "";
  status?: StaffStatus | "";
}

export interface CreateStaffPayload {
  username: string;
  email: string;
  password: string;
  role: StaffRole;
  department_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: StaffGender;
  phone: string;
  emergency_contact?: string;
  address: string;
  aadhaar_pan_no?: string;
  qualification?: string;
  designation: string;
  joining_date: string;
  shift_time: StaffShiftTime;
  medical_reg_no?: string;
  specialization?: string;
  consultation_fee?: number;
  opd_room?: string;
  salary_type: SalaryType;
  base_salary: number;
  consultation_share?: number;
  bank_account_no: string;
  bank_ifsc: string;
}

export interface UpdateStaffPayload {
  department_id?: string;
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: StaffGender;
  phone?: string;
  emergency_contact?: string | null;
  address?: string;
  aadhaar_pan_no?: string | null;
  qualification?: string | null;
  designation?: string;
  joining_date?: string;
  shift_time?: StaffShiftTime;
  medical_reg_no?: string | null;
  specialization?: string | null;
  consultation_fee?: number | null;
  opd_room?: string | null;
  salary_type?: SalaryType;
  base_salary?: number;
  consultation_share?: number;
  bank_account_no?: string;
  bank_ifsc?: string;
}
