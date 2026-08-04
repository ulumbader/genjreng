import type { UploadFileRules } from "../types/upload.ts";

export interface FileDescriptor {
  name: string;
  size: number;
}

export function fileExtension(filename: string): string {
  const basename = filename.split(/[\\/]/).pop() ?? filename;
  const dot = basename.lastIndexOf(".");
  return dot > 0 ? basename.slice(dot + 1).toLowerCase() : "";
}

export function titleFromFilename(filename: string): string {
  const basename = filename.split(/[\\/]/).pop() ?? filename;
  const dot = basename.lastIndexOf(".");
  const withoutExtension = dot > 0 ? basename.slice(0, dot) : basename;
  const normalized = withoutExtension.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return normalized || "Lagu tanpa judul";
}

export function validateFile(
  file: FileDescriptor,
  rules: UploadFileRules,
  label: string,
): string | null {
  const extension = fileExtension(file.name);
  const allowed = rules.extensions.map((value) => value.toLowerCase());

  if (!extension || !allowed.includes(extension)) {
    return `${label} harus berformat ${rules.extensions.map((value) => value.toUpperCase()).join(", ")}.`;
  }

  if (file.size > rules.max_bytes) {
    return `${label} maksimal ${rules.max_mb} MB.`;
  }

  return null;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  const unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** unitIndex;
  const digits = value >= 100 || unitIndex === 0 ? 0 : value >= 10 ? 1 : 2;

  return `${value.toFixed(digits)} ${units[unitIndex]}`;
}

export function nextAvailableTrack(
  usedTrackNumbers: readonly number[],
  reservedTrackNumbers: readonly number[] = [],
): number {
  const used = new Set(
    [...usedTrackNumbers, ...reservedTrackNumbers].filter(
      (value) => Number.isInteger(value) && value > 0,
    ),
  );
  let candidate = 1;
  while (used.has(candidate)) candidate += 1;
  return candidate;
}

export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= items.length ||
    to >= items.length
  ) {
    return [...items];
  }

  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
