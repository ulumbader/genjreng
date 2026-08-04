import { API_BASE_URL, ApiError, getStoredToken } from "./api.ts";
import type { UploadProgressSnapshot } from "../types/upload.ts";

interface ApiUploadSuccess<T> {
  success: true;
  message: string;
  data: T;
}

interface ApiUploadFailure {
  success: false;
  message?: string;
  errors?: Record<string, string[]>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeFieldErrors(value: unknown): Record<string, string[]> {
  if (!isRecord(value)) return {};

  return Object.fromEntries(
    Object.entries(value).flatMap(([field, messages]) => {
      if (typeof messages === "string") return [[field, [messages]]];
      if (!Array.isArray(messages)) return [];

      const normalized = messages.filter(
        (message): message is string => typeof message === "string",
      );
      return normalized.length > 0 ? [[field, normalized]] : [];
    }),
  );
}

function invalidResponseError(status: number): ApiError {
  return new ApiError(
    status === 413
      ? "File melebihi batas upload server."
      : "Server mengirim respons yang tidak dapat dibaca.",
    {},
    status >= 400 ? status : 500,
  );
}

export class UploadCanceledError extends Error {
  constructor(message = "Upload dibatalkan.") {
    super(message);
    this.name = "UploadCanceledError";
  }
}

export interface UploadTask<T> {
  promise: Promise<T>;
  cancel: () => void;
}

export interface UploadOptions {
  method?: "POST" | "PUT" | "PATCH";
  timeoutMs?: number;
  onProgress?: (progress: UploadProgressSnapshot) => void;
}

export function progressSnapshot(loaded: number, total: number): UploadProgressSnapshot {
  const safeLoaded = Number.isFinite(loaded) ? Math.max(0, loaded) : 0;
  const safeTotal = Number.isFinite(total) ? Math.max(0, total) : 0;
  const percent = safeTotal > 0
    ? Math.min(100, Math.max(0, Math.round((safeLoaded / safeTotal) * 100)))
    : null;
  return { loaded: safeLoaded, total: safeTotal, percent };
}

export function parseUploadEnvelope<T>(body: string, status: number): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body) as unknown;
  } catch {
    throw invalidResponseError(status);
  }

  if (!isRecord(parsed)) throw invalidResponseError(status);

  if (status < 200 || status >= 300 || parsed.success !== true) {
    const failure = parsed as ApiUploadFailure & Record<string, unknown>;
    const message = typeof failure.message === "string" && failure.message.trim()
      ? failure.message
      : status === 413
        ? "File melebihi batas upload server."
        : "Upload gagal.";
    throw new ApiError(
      message,
      normalizeFieldErrors(failure.errors),
      status >= 300 ? status : 400,
    );
  }

  if (!Object.prototype.hasOwnProperty.call(parsed, "data")) {
    throw invalidResponseError(status);
  }

  return (parsed as unknown as ApiUploadSuccess<T>).data;
}

export function uploadFormData<T>(
  path: string,
  formData: FormData,
  options: UploadOptions = {},
): UploadTask<T> {
  const xhr = new XMLHttpRequest();
  const method = options.method ?? "POST";
  const url = `${API_BASE_URL.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
  let settled = false;
  let cancelRequest = () => {};

  const promise = new Promise<T>((resolve, reject) => {
    const handleProgress = (event: ProgressEvent) => {
      options.onProgress?.(progressSnapshot(event.loaded, event.lengthComputable ? event.total : 0));
    };

    const cleanup = () => {
      xhr.upload.removeEventListener("progress", handleProgress);
      xhr.removeEventListener("load", handleLoad);
      xhr.removeEventListener("error", handleError);
      xhr.removeEventListener("timeout", handleTimeout);
      xhr.removeEventListener("abort", handleAbort);
    };

    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback();
    };

    const handleLoad = () => {
      try {
        const data = parseUploadEnvelope<T>(xhr.responseText, xhr.status);
        finish(() => resolve(data));
      } catch (error) {
        finish(() => reject(error));
      }
    };

    const handleError = () => finish(() => {
      reject(new ApiError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.", {}, 0));
    });

    const handleTimeout = () => finish(() => {
      reject(new ApiError("Upload melewati batas waktu. Coba lagi.", {}, 408));
    });

    const handleAbort = () => finish(() => reject(new UploadCanceledError()));

    cancelRequest = () => {
      if (settled) return;
      finish(() => {
        try {
          xhr.abort();
        } finally {
          reject(new UploadCanceledError());
        }
      });
    };

    xhr.upload.addEventListener("progress", handleProgress);
    xhr.addEventListener("load", handleLoad);
    xhr.addEventListener("error", handleError);
    xhr.addEventListener("timeout", handleTimeout);
    xhr.addEventListener("abort", handleAbort);

    try {
      xhr.open(method, url, true);
      xhr.setRequestHeader("Accept", "application/json");
      const token = getStoredToken();
      if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      if (options.timeoutMs && Number.isFinite(options.timeoutMs) && options.timeoutMs > 0) {
        xhr.timeout = Math.floor(options.timeoutMs);
      }
      xhr.send(formData);
    } catch {
      finish(() => reject(new ApiError("Upload tidak dapat dimulai.", {}, 0)));
    }
  });

  return {
    promise,
    cancel: cancelRequest,
  };
}
