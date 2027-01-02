import { apiClient } from "@/services/api/axios";
import type { ApiResponse } from "@/types/api";
import type {
  AuthUser,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  ForgotPasswordResponseData,
  LoginRequest,
  LoginResponseData,
  LogoutRequest,
  RefreshTokenRequest,
  RefreshTokenResponseData,
  ResetPasswordRequest,
} from "@/types/auth";

export const authApi = {
  async login(payload: LoginRequest): Promise<ApiResponse<LoginResponseData>> {
    const { data } = await apiClient.post<ApiResponse<LoginResponseData>>(
      "/auth/login",
      payload
    );
    return data;
  },

  async refresh(
    payload: RefreshTokenRequest
  ): Promise<ApiResponse<RefreshTokenResponseData>> {
    const { data } = await apiClient.post<ApiResponse<RefreshTokenResponseData>>(
      "/auth/refresh",
      payload
    );
    return data;
  },

  async logout(payload: LogoutRequest): Promise<ApiResponse<null>> {
    const { data } = await apiClient.post<ApiResponse<null>>(
      "/auth/logout",
      payload
    );
    return data;
  },

  async getMe(): Promise<ApiResponse<AuthUser>> {
    const { data } = await apiClient.get<ApiResponse<AuthUser>>("/auth/me");
    return data;
  },

  async changePassword(payload: ChangePasswordRequest): Promise<ApiResponse<null>> {
    const { data } = await apiClient.patch<ApiResponse<null>>(
      "/auth/change-password",
      payload
    );
    return data;
  },

  async forgotPassword(
    payload: ForgotPasswordRequest
  ): Promise<ApiResponse<ForgotPasswordResponseData | null>> {
    const { data } = await apiClient.post<
      ApiResponse<ForgotPasswordResponseData | null>
    >("/auth/forgot-password", payload);
    return data;
  },

  async resetPassword(payload: ResetPasswordRequest): Promise<ApiResponse<null>> {
    const { data } = await apiClient.post<ApiResponse<null>>(
      "/auth/reset-password",
      payload
    );
    return data;
  },
};
