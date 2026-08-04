import type { UploadQueueItem } from "../types/upload.ts";
import { moveItem } from "./uploadUtils.ts";

export const MAX_CONCURRENT_UPLOADS = 2;

export function activeUploadCount(items: readonly UploadQueueItem[]): number {
  return items.filter((item) => item.status === "uploading").length;
}

export function hasUploadValidationErrors(item: UploadQueueItem): boolean {
  return Object.values(item.validationErrors ?? {}).some(Boolean);
}

export function isQueueItemUploadable(item: UploadQueueItem): boolean {
  return item.error === null
    && !hasUploadValidationErrors(item)
    && Number.isInteger(item.duration)
    && (item.duration ?? 0) > 0;
}

export function nextQueuedIds(
  items: readonly UploadQueueItem[],
  maxConcurrent: number = MAX_CONCURRENT_UPLOADS,
): string[] {
  const limit = Number.isFinite(maxConcurrent)
    ? Math.max(0, Math.floor(maxConcurrent))
    : 0;
  const available = Math.max(0, limit - activeUploadCount(items));
  if (available === 0) return [];

  const seen = new Set<string>();
  const ids: string[] = [];
  for (const item of items) {
    if (
      item.status !== "queued"
      || !isQueueItemUploadable(item)
      || seen.has(item.id)
    ) continue;
    seen.add(item.id);
    ids.push(item.id);
    if (ids.length === available) break;
  }
  return ids;
}

export function retryFailed<TResult>(
  items: readonly UploadQueueItem<TResult>[],
  itemId?: string,
): UploadQueueItem<TResult>[] {
  return items.map((item) => {
    const selected = (item.status === "failed" || item.status === "canceled")
      && (itemId === undefined || item.id === itemId);
    if (!selected) return item;
    const needsMetadata = !Number.isInteger(item.duration) || (item.duration ?? 0) <= 0;
    const blockedByValidation = hasUploadValidationErrors(item);
    return {
      ...item,
      status: needsMetadata ? "reading" : blockedByValidation ? "ready" : "queued",
      error: null,
      progress: { loaded: 0, total: item.file.size, percent: 0 },
    };
  });
}

export function reorderUploadQueue<TResult>(
  items: readonly UploadQueueItem<TResult>[],
  from: number,
  to: number,
): UploadQueueItem<TResult>[] {
  if (items.some((item) => item.status === "queued" || item.status === "uploading")) {
    return [...items];
  }
  return moveItem(items, from, to);
}
