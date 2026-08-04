export class AudioMetadataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AudioMetadataError";
  }
}

export const AUDIO_METADATA_TIMEOUT_MS = 30_000;

export function readAudioDuration(
  file: File,
  signal?: AbortSignal,
  timeoutMs: number = AUDIO_METADATA_TIMEOUT_MS,
): Promise<number> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Pembacaan metadata dibatalkan.", "AbortError"));
      return;
    }

    const audio = document.createElement("audio");
    let objectUrl: string;
    try {
      objectUrl = URL.createObjectURL(file);
    } catch {
      reject(new AudioMetadataError("File audio tidak dapat dibaca."));
      return;
    }
    let settled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const cleanup = () => {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      audio.removeEventListener("loadedmetadata", handleLoaded);
      audio.removeEventListener("error", handleError);
      signal?.removeEventListener("abort", handleAbort);
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(objectUrl);
    };

    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback();
    };

    const handleLoaded = () => {
      const duration = audio.duration;
      if (!Number.isFinite(duration) || duration <= 0) {
        finish(() => reject(new AudioMetadataError("Durasi audio tidak dapat dibaca.")));
        return;
      }
      finish(() => resolve(Math.max(1, Math.round(duration))));
    };

    const handleError = () => {
      finish(() => reject(new AudioMetadataError("Metadata audio gagal dibaca.")));
    };

    const handleAbort = () => {
      finish(() => reject(new DOMException("Pembacaan metadata dibatalkan.", "AbortError")));
    };

    const handleTimeout = () => {
      finish(() => reject(new AudioMetadataError("Pembacaan metadata audio terlalu lama.")));
    };

    audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", handleLoaded);
    audio.addEventListener("error", handleError);
    signal?.addEventListener("abort", handleAbort, { once: true });
    if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
      timeoutId = setTimeout(handleTimeout, Math.floor(timeoutMs));
    }
    try {
      audio.src = objectUrl;
    } catch {
      finish(() => reject(new AudioMetadataError("File audio tidak dapat dibaca.")));
    }
  });
}
