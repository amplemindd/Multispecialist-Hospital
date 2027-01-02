import type { UserRole } from "@/constants/roles";
import type { UserStatus } from "@/types/auth";

export interface UserLinkedStaff {
  id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  designation: string;
}

export interface ManagedUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  allowed_floor_ids: string[];
  failed_attempts?: number;
  locked_until?: string | null;
  last_login_at?: string | null;
  created_at?: string;
  updated_at?: string;
  staff: UserLinkedStaff | null;
}

export interface UserFilters {
  role?: UserRole | "";
  status?: UserStatus | "";
  search?: string;
}

export interface CreateUserPayload {
  username: string;
  email: string;
  password: string;
  role: UserRole;
  allowed_floor_ids: string[];
  staff_id?: string | null;
}
