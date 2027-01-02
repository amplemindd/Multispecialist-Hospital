import axios from "axios";
import type { ApiErrorResponse } from "@/types/api";

export interface NormalizedApiError {
  statusCode: number | null;
  message: string;
  details?: unknown;
  isNetworkError: boolean;
}

export function extractApiError(
  error: unknown,
  fallbackMessage = "Something went wrong. Please try again."
): NormalizedApiError {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (!error.response) {
      return {
        statusCode: null,
        message: "Unable to connect to the server. Please check that the server is running and try again.",
        isNetworkError: true,
      };
    }

    const { status, data } = error.response;
    const serverMessage =
      typeof data?.message === "string" && data.message.trim().length > 0
        ? data.message
        : fallbackMessage;

    return {
      statusCode: status,
      message: serverMessage,
      details: data?.details,
      isNetworkError: false,
    };
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return {
      statusCode: null,
      message: error.message,
      isNetworkError: false,
    };
  }

  return {
    statusCode: null,
    message: fallbackMessage,
    isNetworkError: false,
  };
}
