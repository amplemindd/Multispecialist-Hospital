import type { UserRole } from "@/constants/roles";

export type UserStatus = "ACTIVE" | "INACTIVE" | "LOCKED";

export interface AuthStaffSummary {
  id: string;
  employee_code?: string;
  first_name?: string;
  last_name?: string;
  department_id?: string | null;
  designation?: string | null;
  is_doctor?: boolean;
  status?: string;
  phone?: string | null;
  [key: string]: unknown;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  allowed_floor_ids: string[];
  last_login_at?: string | null;
  created_at?: string;
  staff: AuthStaffSummary | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponseData {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponseData {
  accessToken: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponseData {
  resetToken?: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}
