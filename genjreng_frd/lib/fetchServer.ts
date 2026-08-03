import type { ApiSuccessResponse } from "@/types/api";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1";

/**
 * Server-side fetch helper for public (no auth) endpoints.
 * Used by Server Components that cannot access localStorage.
 * Throws on failure so calling code can catch and show error UI.
 */
export async function fetchPublic<T>(
  path: string,
  options?: { revalidate?: number | false },
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: options?.revalidate ?? 60 },
  });

  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${res.statusText}`);
  }

  const json: ApiSuccessResponse<T> = await res.json();

  if (!json.success) {
    throw new Error((json as unknown as { message: string }).message ?? "Unknown error");
  }

  return json.data;
}
