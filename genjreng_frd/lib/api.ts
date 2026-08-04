import type { ApiSuccessResponse, ApiErrorResponse, PaginationMeta } from "@/types/api";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1";

/**
 * Structured error thrown when the API returns { success: false }.
 */
export class ApiError extends Error {
  /** Per-field validation errors (e.g. { email: ["The email field is required."] }) */
  errors: Record<string, string[]>;
  /** HTTP status code */
  status: number;

  constructor(
    message: string,
    errors: Record<string, string[]> = {},
    status: number = 400,
  ) {
    super(message);
    this.name = "ApiError";
    this.errors = errors;
    this.status = status;
  }
}

let runtimeAuthTokenProvider: (() => string | null) | null = null;

/**
 * Register the hydrated auth store as the browser's source of truth. This
 * keeps requests working when localStorage is unavailable and avoids reading
 * a stale persisted token during an account transition.
 */
export function registerAuthTokenProvider(provider: () => string | null): void {
  runtimeAuthTokenProvider = provider;
}

/**
 * Get the current browser auth token without importing the store directly.
 * Before the auth store registers, persisted localStorage remains a fallback.
 */
export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;

  if (runtimeAuthTokenProvider) {
    return runtimeAuthTokenProvider();
  }

  try {
    const raw = localStorage.getItem("genjreng-auth");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.state?.token ?? null;
  } catch {
    return null;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  /** JSON body — will be serialised automatically. Ignored for FormData. */
  body?: unknown;
  /** If true, send body as FormData (multipart/form-data). */
  formData?: FormData;
  /** Skip attaching Authorization header. */
  noAuth?: boolean;
  /** Pin this request to a caller-captured auth identity. */
  authToken?: string | null;
}

/**
 * Central fetch wrapper for the Genjreng backend API.
 *
 * - Prefixes every path with NEXT_PUBLIC_API_BASE_URL.
 * - Auto-attaches `Authorization: Bearer {token}` when available.
 * - Auto-parses the JSON envelope (`success`, `message`, `data | errors`).
 * - Throws `ApiError` when `success: false`.
 *
 * Usage:
 *   const data = await api<{ user: User; token: string }>("/auth/login", {
 *     method: "POST",
 *     body: { email, password },
 *   });
 */
export async function api<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, formData, noAuth, authToken, headers: extraHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(typeof extraHeaders === "object" && !Array.isArray(extraHeaders)
      ? (extraHeaders as Record<string, string>)
      : {}),
  };

  // Attach Bearer token if present
  if (!noAuth) {
    const token = authToken === undefined ? getStoredToken() : authToken;
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  let fetchBody: BodyInit | undefined;

  if (formData) {
    // Let the browser set Content-Type with boundary
    fetchBody = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    fetchBody = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    body: fetchBody,
  });

  // Handle non-JSON responses (e.g. stream endpoint errors still return JSON)
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    if (!res.ok) {
      throw new ApiError("Server error", {}, res.status);
    }
    // Non-JSON success (e.g. audio stream) — caller handles raw response
    return undefined as unknown as T;
  }

  const json: ApiSuccessResponse<T> | ApiErrorResponse = await res.json();

  if (!json.success) {
    const err = json as ApiErrorResponse;
    throw new ApiError(err.message, err.errors, res.status);
  }

  return (json as ApiSuccessResponse<T>).data;
}

/**
 * Like `api()` but also returns `meta` for paginated endpoints.
 * Usage:
 *   const { data, meta } = await apiPaginated<Like[]>("/likes?page=1");
 */
export async function apiPaginated<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<{ data: T; meta: PaginationMeta }> {
  const { body, formData, noAuth, authToken, headers: extraHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(typeof extraHeaders === "object" && !Array.isArray(extraHeaders)
      ? (extraHeaders as Record<string, string>)
      : {}),
  };

  if (!noAuth) {
    const token = authToken === undefined ? getStoredToken() : authToken;
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  let fetchBody: BodyInit | undefined;
  if (formData) {
    fetchBody = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    fetchBody = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    body: fetchBody,
  });

  const json = await res.json();

  if (!json.success) {
    throw new ApiError(json.message, json.errors ?? {}, res.status);
  }

  return { data: json.data as T, meta: json.meta as PaginationMeta };
}
