"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/features/auth/api/auth.api";
import { registerAuthFailureHandler } from "@/services/api/axios";
import { tokenStorage } from "@/services/api/tokenStorage";
import { AUTH_ROUTES } from "@/constants/routes";
import type { AuthUser, ChangePasswordRequest, LoginRequest } from "@/types/auth";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginRequest, rememberMe: boolean) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  changePassword: (payload: ChangePasswordRequest) => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    tokenStorage.clearTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthFailureHandler(() => {
      setUser(null);
      router.replace(AUTH_ROUTES.LOGIN);
    });
    return () => {
      registerAuthFailureHandler(null);
    };
  }, [router]);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    const accessToken = tokenStorage.getAccessToken();
    const refreshToken = tokenStorage.getRefreshToken();
    if (!accessToken && !refreshToken) {
      setUser(null);
      return null;
    }

    try {
      const response = await authApi.getMe();
      const fetchedUser = response.data ?? null;
      setUser(fetchedUser);
      return fetchedUser;
    } catch {
      clearSession();
      return null;
    }
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const accessToken = tokenStorage.getAccessToken();
      const refreshToken = tokenStorage.getRefreshToken();
      if (!accessToken && !refreshToken) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const response = await authApi.getMe();
        if (active) setUser(response.data ?? null);
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(
    async (payload: LoginRequest, rememberMe: boolean): Promise<AuthUser> => {
      const response = await authApi.login(payload);
      if (!response.data) {
        throw new Error(response.message || "Login failed. Please try again.");
      }

      const { accessToken, refreshToken, user: loggedInUser } = response.data;
      tokenStorage.setTokens(accessToken, refreshToken, rememberMe);
      tokenStorage.clearPendingResetToken();
      setUser(loggedInUser);
      return loggedInUser;
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      if (refreshToken) {
        await authApi.logout({ refreshToken });
      }
    } catch {
      // Clear local session regardless of server logout errors.
    } finally {
      clearSession();
      router.replace(AUTH_ROUTES.LOGIN);
    }
  }, [clearSession, router]);

  const changePassword = useCallback(
    async (payload: ChangePasswordRequest): Promise<string> => {
      const response = await authApi.changePassword(payload);
      clearSession();
      return (
        response.message || "Password changed successfully. Please sign in again."
      );
    },
    [clearSession]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      logout,
      refreshUser,
      changePassword,
    }),
    [user, isLoading, login, logout, refreshUser, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
