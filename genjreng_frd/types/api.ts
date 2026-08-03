/**
 * Generic API response types based on API.md contract.
 *
 * Format sukses:
 *   { success: true, message: string, data: T }
 *
 * Format error:
 *   { success: false, message: string, errors: Record<string, string[]> | {} }
 */

/** Wrapper untuk response sukses dari backend */
export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

/** Wrapper untuk response error dari backend */
export interface ApiErrorResponse {
  success: false;
  message: string;
  errors: Record<string, string[]>;
}

/** Union type — representasi sembarang response API */
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

/** Metadata pagination (dipakai oleh GET /songs, GET /likes, GET /history) */
export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

/** Wrapper sukses yang menyertakan pagination meta */
export interface ApiPaginatedResponse<T> extends ApiSuccessResponse<T> {
  meta: PaginationMeta;
}
