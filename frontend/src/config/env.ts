const DEFAULT_API_BASE_URL = "http://localhost:5000/api/v1";

function normalizeBaseUrl(raw?: string): string {
  const value = raw?.trim() || DEFAULT_API_BASE_URL;
  return value.replace(/\/+$/, "");
}

export const env = {
  apiBaseUrl: normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL),
} as const;
