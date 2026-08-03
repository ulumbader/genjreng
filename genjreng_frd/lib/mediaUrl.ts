const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1";
const STORAGE_URL = API_BASE.replace(/\/api\/v1\/?$/, "/storage");

/** Convert a storage-relative media path from the API into a browser URL. */
export function mediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:") || path.startsWith("blob:")) {
    return path;
  }
  return `${STORAGE_URL}/${path.replace(/^\/+/, "")}`;
}
