"use client";

import { useId } from "react";
import { CheckCircle2, CircleX, LoaderCircle, RotateCcw, X } from "lucide-react";
import type { UploadQueueItem } from "@/types/upload";
import { formatBytes } from "@/lib/uploadUtils";

interface UploadProgressProps<TResult = unknown> {
  item: UploadQueueItem<TResult>;
  onCancel?: () => void;
  onRetry?: () => void;
  onRemove?: () => void;
}

const statusLabels: Record<UploadQueueItem["status"], string> = {
  reading: "Membaca metadata",
  ready: "Siap",
  queued: "Menunggu giliran",
  uploading: "Mengunggah",
  success: "Berhasil",
  failed: "Gagal",
  canceled: "Dibatalkan",
};

export default function UploadProgress<TResult>({
  item,
  onCancel,
  onRetry,
  onRemove,
}: UploadProgressProps<TResult>) {
  const titleId = useId();
  const displayName = item.title || item.file.name;
  const displayPercent = item.status === "success" ? 100 : item.progress.percent;
  const displayTotal = item.progress.total || item.file.size;
  const displayLoaded = item.status === "success" ? displayTotal : item.progress.loaded;
  const progressText = displayPercent === null ? "Menghitung progres" : `${displayPercent}%`;

  return (
    <article className="rounded-xl border border-border-subtle bg-bg-elevated p-4" aria-labelledby={titleId}>
      <div className="flex items-start gap-3">
        <div className="mt-0.5 text-text-secondary" aria-hidden="true">
          {item.status === "uploading" || item.status === "reading" ? (
            <LoaderCircle className="animate-spin motion-reduce:animate-none" size={20} />
          ) : item.status === "success" ? (
            <CheckCircle2 className="text-green-400" size={20} />
          ) : item.status === "failed" || item.status === "canceled" ? (
            <CircleX className="text-red-400" size={20} />
          ) : (
            <LoaderCircle size={20} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p id={titleId} className="truncate font-medium text-text-primary">{displayName}</p>
            <span
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className="text-xs font-medium text-text-secondary"
            >
              {statusLabels[item.status]}
            </span>
          </div>
          <p className="truncate text-xs text-text-secondary">{item.file.name}</p>

          {(item.status === "uploading" || item.status === "success") && (
            <div className="mt-3">
              <progress
                className="h-2 w-full overflow-hidden rounded-full accent-accent-magenta"
                max={100}
                value={displayPercent ?? undefined}
                aria-label={`Progres upload ${displayName}`}
                aria-valuetext={progressText}
              />
              <div className="mt-1 flex justify-between gap-3 font-mono text-xs tabular-nums text-text-secondary">
                <span>{progressText}</span>
                <span>
                  {formatBytes(displayLoaded)} / {formatBytes(displayTotal)}
                </span>
              </div>
            </div>
          )}

          {item.error && <p role="alert" className="mt-2 text-sm text-red-400">{item.error}</p>}
        </div>

        <div className="flex items-center gap-1">
          {item.status === "uploading" && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta"
              aria-label={`Batalkan upload ${displayName}`}
            >
              <X size={18} />
            </button>
          )}
          {(item.status === "failed" || item.status === "canceled") && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              aria-label={`Coba lagi ${displayName}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-2.5 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta"
            >
              <RotateCcw aria-hidden="true" size={14} /> Coba Lagi
            </button>
          )}
          {item.status !== "uploading" && onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta"
              aria-label={`Hapus ${displayName} dari daftar`}
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
