const ACCESS_TOKEN_KEY = "mhms_access_token";
const REFRESH_TOKEN_KEY = "mhms_refresh_token";
const STORAGE_MODE_KEY = "mhms_storage_mode";
const RESET_TOKEN_KEY = "mhms_pending_reset_token";

type StorageMode = "local" | "session";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function getStorage(mode: StorageMode): Storage | null {
  if (!isBrowser()) return null;
  return mode === "local" ? window.localStorage : window.sessionStorage;
}

function getActiveMode(): StorageMode {
  if (!isBrowser()) return "session";
  const localMode = window.localStorage.getItem(STORAGE_MODE_KEY);
  if (localMode === "local") return "local";
  if (window.sessionStorage.getItem(ACCESS_TOKEN_KEY) || window.sessionStorage.getItem(REFRESH_TOKEN_KEY)) {
    return "session";
  }
  if (window.localStorage.getItem(ACCESS_TOKEN_KEY) || window.localStorage.getItem(REFRESH_TOKEN_KEY)) {
    return "local";
  }
  return "session";
}

export const tokenStorage = {
  getAccessToken(): string | null {
    if (!isBrowser()) return null;
    return (
      window.localStorage.getItem(ACCESS_TOKEN_KEY) ||
      window.sessionStorage.getItem(ACCESS_TOKEN_KEY)
    );
  },

  getRefreshToken(): string | null {
    if (!isBrowser()) return null;
    return (
      window.localStorage.getItem(REFRESH_TOKEN_KEY) ||
      window.sessionStorage.getItem(REFRESH_TOKEN_KEY)
    );
  },

  setTokens(accessToken: string, refreshToken: string, rememberMe: boolean): void {
    if (!isBrowser()) return;
    this.clearTokens();
    const mode: StorageMode = rememberMe ? "local" : "session";
    const target = getStorage(mode);
    if (!target) return;
    target.setItem(ACCESS_TOKEN_KEY, accessToken);
    target.setItem(REFRESH_TOKEN_KEY, refreshToken);
    if (rememberMe) {
      window.localStorage.setItem(STORAGE_MODE_KEY, "local");
    }
  },

  updateAccessToken(accessToken: string): void {
    if (!isBrowser()) return;
    const target = getStorage(getActiveMode());
    target?.setItem(ACCESS_TOKEN_KEY, accessToken);
  },

  clearTokens(): void {
    if (!isBrowser()) return;
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    window.localStorage.removeItem(STORAGE_MODE_KEY);
    window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  },

  setPendingResetToken(token: string): void {
    if (!isBrowser()) return;
    window.sessionStorage.setItem(RESET_TOKEN_KEY, token);
  },

  getPendingResetToken(): string | null {
    if (!isBrowser()) return null;
    return window.sessionStorage.getItem(RESET_TOKEN_KEY);
  },

  clearPendingResetToken(): void {
    if (!isBrowser()) return;
    window.sessionStorage.removeItem(RESET_TOKEN_KEY);
  },
};
