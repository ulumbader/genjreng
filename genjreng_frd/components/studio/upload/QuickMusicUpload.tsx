"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Layers3, LoaderCircle, Music2, RotateCcw } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import { api, apiPaginated, ApiError } from "@/lib/api";
import { readAudioDuration } from "@/lib/audioMetadata";
import { UploadCanceledError, uploadFormData, type UploadTask } from "@/lib/upload";
import {
  hasUploadValidationErrors,
  isQueueItemUploadable,
  MAX_CONCURRENT_UPLOADS,
} from "@/lib/uploadQueue";
import { moveItem, nextAvailableTrack, titleFromFilename, validateFile } from "@/lib/uploadUtils";
import type {
  UploadAlbum,
  UploadDashboardData,
  UploadGenre,
  UploadLimits,
  UploadQueueItem,
  UploadSong,
  UploadValidationErrors,
} from "@/types/upload";
import AlbumPicker from "./AlbumPicker";
import AudioDropzone from "./AudioDropzone";
import CreateAlbumInline from "./CreateAlbumInline";
import SongAdvancedFields from "./SongAdvancedFields";
import UploadProgress from "./UploadProgress";

type UploadMode = "single" | "album";
type SongItem = UploadQueueItem<UploadSong>;

const AUDIO_ACCEPT = ".mp3,.wav,.ogg,.flac,.m4a,.aac,.wma,.aiff,.aif,.opus,.webm,.alac,.ape,.dsf,.dff,.wv,audio/mpeg,audio/wav,audio/ogg,audio/flac,audio/x-flac,audio/mp4,audio/aac,audio/x-ms-wma,audio/aiff,audio/x-aiff,audio/opus,audio/webm,audio/x-ape,audio/x-wavpack";
const COVER_ACCEPT = ".jpg,.jpeg,.png,.gif,.webp,image/jpeg,image/png,image/gif,image/webp";

function newUploadId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function firstValidationMessage(error: ApiError): string {
  const first = Object.values(error.errors).flat()[0];
  return first ?? error.message;
}

function friendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Sesi berakhir. Silakan masuk kembali.";
    if (error.status === 403) return "Akun ini tidak memiliki akses untuk upload.";
    if (error.status === 422) return firstValidationMessage(error);
    if (error.status === 0) return "Backend tidak dapat dijangkau. Pastikan Laragon aktif lalu coba lagi.";
    return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return "Terjadi masalah saat memproses upload. Coba lagi.";
}

function apiValidationErrors(error: ApiError): UploadValidationErrors {
  const first = (field: string) => error.errors[field]?.[0];
  return {
    file: first("file_path"),
    title: first("title"),
    duration: first("duration"),
    album: first("album_id"),
    genre: first("genre_id"),
    trackNumber: first("track_number"),
    cover: first("cover_image"),
  };
}

function hasRetryBlockingValidationErrors(item: SongItem): boolean {
  return Object.entries(item.validationErrors ?? {}).some(
    ([field, message]) => field !== "duration" && Boolean(message),
  );
}

function clearFieldError(
  errors: Record<string, string[]>,
  field: string,
): Record<string, string[]> {
  if (!(field in errors)) return errors;
  const next = { ...errors };
  delete next[field];
  return next;
}

function createReadingItem(file: File): SongItem {
  return {
    id: newUploadId(),
    file,
    title: titleFromFilename(file.name),
    duration: null,
    status: "reading",
    progress: { loaded: 0, total: file.size, percent: 0 },
    error: null,
    trackNumberSource: "auto",
  };
}

function assignAutomaticTracks(items: SongItem[], album: UploadAlbum | null): SongItem[] {
  const existing = album?.songs?.map((song) => song.track_number) ?? [];
  const reservedManual = items
    .filter((item) => (
      item.trackNumberSource === "manual"
      && Number.isInteger(item.trackNumber)
      && (item.trackNumber ?? 0) > 0
    ))
    .map((item) => item.trackNumber as number);
  const used = [...existing, ...reservedManual];

  return items.map((item) => {
    if (item.trackNumberSource === "manual") return item;
    const trackNumber = nextAvailableTrack(used);
    used.push(trackNumber);
    return { ...item, trackNumber, trackNumberSource: "auto" };
  });
}

function validateAlbumQueueItems(
  items: SongItem[],
  album: UploadAlbum,
  limits: UploadLimits,
): SongItem[] {
  const existingTracks = new Set(
    (album.songs ?? []).map((song) => song.track_number),
  );
  const manualTrackCounts = new Map<number, number>();

  items.forEach((item) => {
    if (
      item.status !== "success"
      && item.trackNumberSource === "manual"
      && Number.isInteger(item.trackNumber)
      && (item.trackNumber ?? 0) > 0
    ) {
      const trackNumber = item.trackNumber as number;
      manualTrackCounts.set(trackNumber, (manualTrackCounts.get(trackNumber) ?? 0) + 1);
    }
  });

  return items.map((item) => {
    if (item.status === "success") return item;

    const validationErrors: UploadValidationErrors = {};
    const audioError = validateFile(item.file, limits.audio, "File audio");
    const coverError = item.coverFile
      ? validateFile(item.coverFile, limits.cover, "Cover")
      : null;

    if (audioError) validationErrors.file = audioError;
    if (!item.title.trim()) validationErrors.title = "Judul wajib diisi.";
    else if (item.title.length > 255) validationErrors.title = "Judul maksimal 255 karakter.";
    if (!Number.isInteger(item.duration) || (item.duration ?? 0) <= 0) {
      validationErrors.duration = "Durasi audio belum berhasil dibaca.";
    }
    if (coverError) validationErrors.cover = coverError;

    if (item.trackNumberSource === "manual") {
      const trackNumber = item.trackNumber;
      if (!Number.isInteger(trackNumber) || (trackNumber ?? 0) <= 0) {
        validationErrors.trackNumber = "Nomor track harus berupa bilangan bulat positif.";
      } else if (
        existingTracks.has(trackNumber as number)
        || (manualTrackCounts.get(trackNumber as number) ?? 0) > 1
      ) {
        validationErrors.trackNumber = "Nomor track tersebut sudah digunakan di album ini.";
      }
    }

    return { ...item, validationErrors };
  });
}

export default function QuickMusicUpload() {
  const singleFieldsId = useId();
  const [mode, setMode] = useState<UploadMode>("single");
  const [dashboard, setDashboard] = useState<UploadDashboardData | null>(null);
  const [genres, setGenres] = useState<UploadGenre[]>([]);
  const [albums, setAlbums] = useState<UploadAlbum[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState<string | null>(null);

  const [singleItem, setSingleItem] = useState<SongItem | null>(null);
  const [singleGenreId, setSingleGenreId] = useState<number | null>(null);
  const [singleCover, setSingleCover] = useState<File | null>(null);
  const [singleCoverError, setSingleCoverError] = useState<string | null>(null);
  const [singleFieldErrors, setSingleFieldErrors] = useState<Record<string, string[]>>({});

  const [selectedAlbumId, setSelectedAlbumId] = useState<number | null>(null);
  const [albumDetail, setAlbumDetail] = useState<UploadAlbum | null>(null);
  const [albumLoading, setAlbumLoading] = useState(false);
  const [albumError, setAlbumError] = useState<string | null>(null);
  const [albumItems, setAlbumItems] = useState<SongItem[]>([]);
  const [dropError, setDropError] = useState<string | null>(null);
  const [runningQueue, setRunningQueue] = useState(false);
  const [albumCreationBusy, setAlbumCreationBusy] = useState(false);

  const metadataControllers = useRef(new Map<string, AbortController>());
  const uploadTasks = useRef(new Map<string, UploadTask<UploadSong>>());
  const albumLoadSequence = useRef(0);
  const albumLoadPending = useRef(false);
  const runningQueueRef = useRef(false);
  const albumCreationRef = useRef(false);

  useEffect(() => {
    let active = true;
    const metadataMap = metadataControllers.current;
    const taskMap = uploadTasks.current;
    const load = async () => {
      try {
        const dashboardData = await api<UploadDashboardData>("/studio/dashboard");
        if (!active) return;
        setDashboard(dashboardData);

        if (dashboardData.artist) {
          const [genreData, albumData] = await Promise.all([
            api<UploadGenre[]>("/genres", { noAuth: true }),
            apiPaginated<UploadAlbum[]>("/studio/albums?per_page=100"),
          ]);
          if (!active) return;
          setGenres(genreData);
          setAlbums(albumData.data);
        }
      } catch (error) {
        if (active) setInitialError(friendlyError(error));
      } finally {
        if (active) setInitialLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
      metadataMap.forEach((controller) => controller.abort());
      taskMap.forEach((task) => task.cancel());
    };
  }, []);

  const limits: UploadLimits | null = dashboard?.upload_limits ?? null;
  const isSingleBusy = singleItem?.status === "reading" || singleItem?.status === "uploading";

  const readItemMetadata = async (
    item: SongItem,
    update: (id: string, changes: Partial<SongItem>) => void,
  ) => {
    metadataControllers.current.get(item.id)?.abort();
    const controller = new AbortController();
    metadataControllers.current.set(item.id, controller);
    try {
      const duration = await readAudioDuration(item.file, controller.signal);
      update(item.id, { duration, status: "ready", error: null });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      update(item.id, { status: "failed", error: friendlyError(error) });
    } finally {
      if (metadataControllers.current.get(item.id) === controller) {
        metadataControllers.current.delete(item.id);
      }
    }
  };

  const selectSingleFile = (files: File[]) => {
    if (!limits || !files[0]) return;
    const file = files[0];
    const validationError = validateFile(file, limits.audio, "File audio");
    if (validationError) {
      setSingleItem({
        ...createReadingItem(file),
        status: "failed",
        error: validationError,
        validationErrors: { file: validationError },
      });
      return;
    }

    if (singleItem) {
      metadataControllers.current.get(singleItem.id)?.abort();
      uploadTasks.current.get(singleItem.id)?.cancel();
    }
    const item = createReadingItem(file);
    setSingleFieldErrors({});
    setSingleItem(item);
    void readItemMetadata(item, (id, changes) => {
      setSingleItem((current) => current?.id === id ? { ...current, ...changes } : current);
    });
  };

  const selectSingleCover = (file: File | null) => {
    setSingleFieldErrors((current) => clearFieldError(current, "cover_image"));
    if (!file || !limits) {
      setSingleCover(file);
      setSingleCoverError(null);
      return;
    }
    const validationError = validateFile(file, limits.cover, "Cover");
    setSingleCoverError(validationError);
    setSingleCover(validationError ? null : file);
  };

  const uploadSingle = async () => {
    const item = singleItem;
    if (
      !item
      || !singleCover
      || !singleGenreId
      || !item.duration
      || !item.title.trim()
      || item.status === "reading"
      || item.status === "uploading"
      || item.status === "success"
      || hasUploadValidationErrors(item)
      || uploadTasks.current.has(item.id)
    ) return;

    setSingleFieldErrors({});
    setSingleItem((current) => current ? {
      ...current,
      status: "uploading",
      error: null,
      progress: { loaded: 0, total: current.file.size, percent: 0 },
    } : current);

    const formData = new FormData();
    formData.set("mode", "single");
    formData.set("title", item.title);
    formData.set("genre_id", String(singleGenreId));
    formData.set("file_path", item.file);
    formData.set("cover_image", singleCover);
    formData.set("duration", String(item.duration));

    const task = uploadFormData<UploadSong>("/studio/songs", formData, {
      onProgress: (progress) => {
        setSingleItem((current) => current?.id === item.id ? { ...current, progress } : current);
      },
    });
    uploadTasks.current.set(item.id, task);

    try {
      const result = await task.promise;
      setSingleItem((current) => current?.id === item.id ? {
        ...current,
        status: "success",
        result,
        progress: { loaded: current.file.size, total: current.file.size, percent: 100 },
      } : current);
    } catch (error) {
      if (error instanceof ApiError) setSingleFieldErrors(error.errors);
      setSingleItem((current) => current?.id === item.id ? {
        ...current,
        status: error instanceof UploadCanceledError ? "canceled" : "failed",
        error: error instanceof UploadCanceledError ? error.message : friendlyError(error),
      } : current);
    } finally {
      if (uploadTasks.current.get(item.id) === task) {
        uploadTasks.current.delete(item.id);
      }
    }
  };

  const loadAlbum = async (albumId: number | null) => {
    const sequence = ++albumLoadSequence.current;
    albumLoadPending.current = albumId !== null;
    setSelectedAlbumId(albumId);
    setAlbumDetail(null);
    setAlbumError(null);
    if (!albumId) {
      setAlbumLoading(false);
      return;
    }
    setAlbumLoading(true);
    try {
      const detail = await api<UploadAlbum>(`/studio/albums/${albumId}`);
      if (sequence !== albumLoadSequence.current) return;
      setAlbumDetail(detail);
      setAlbumItems((items) => assignAutomaticTracks(items.map((item) => ({
        ...item,
        validationErrors: { ...item.validationErrors, album: undefined },
      })), detail));
    } catch (error) {
      if (sequence === albumLoadSequence.current) setAlbumError(friendlyError(error));
    } finally {
      if (sequence === albumLoadSequence.current) {
        albumLoadPending.current = false;
        setAlbumLoading(false);
      }
    }
  };

  const addAlbumFiles = (files: File[]) => {
    if (!limits) return;
    setDropError(null);
    const accepted: SongItem[] = [];
    const errors: string[] = [];

    files.forEach((file) => {
      const validationError = validateFile(file, limits.audio, "File audio");
      if (validationError) errors.push(`${file.name}: ${validationError}`);
      else accepted.push(createReadingItem(file));
    });

    if (errors.length > 0) setDropError(errors.join(" "));
    if (accepted.length === 0) return;

    setAlbumItems((current) => assignAutomaticTracks([...current, ...accepted], albumDetail));
    accepted.forEach((item) => {
      void readItemMetadata(item, (id, changes) => {
        setAlbumItems((current) => current.map((entry) => entry.id === id ? { ...entry, ...changes } : entry));
      });
    });
  };

  const updateAlbumItem = (id: string, changes: Partial<SongItem>) => {
    setAlbumItems((items) => items.map((item) => item.id === id ? { ...item, ...changes } : item));
  };

  const removeAlbumItem = (id: string) => {
    if (runningQueueRef.current) return;
    metadataControllers.current.get(id)?.abort();
    uploadTasks.current.get(id)?.cancel();
    setAlbumItems((items) => assignAutomaticTracks(items.filter((item) => item.id !== id), albumDetail));
  };

  const reorderAlbumItem = (from: number, to: number) => {
    if (runningQueueRef.current) return;
    setAlbumItems((items) => assignAutomaticTracks(moveItem(items, from, to), albumDetail));
  };

  const uploadAlbumItem = async (
    item: SongItem,
    targetAlbumId: number | null = selectedAlbumId,
  ): Promise<void> => {
    if (
      !targetAlbumId
      || !isQueueItemUploadable({ ...item, error: null })
      || uploadTasks.current.has(item.id)
      || uploadTasks.current.size >= MAX_CONCURRENT_UPLOADS
    ) return;
    updateAlbumItem(item.id, {
      status: "uploading",
      error: null,
      progress: { loaded: 0, total: item.file.size, percent: 0 },
    });

    const formData = new FormData();
    formData.set("mode", "album");
    formData.set("album_id", String(targetAlbumId));
    formData.set("title", item.title);
    formData.set("file_path", item.file);
    formData.set("duration", String(item.duration));
    if (item.genreId) formData.set("genre_id", String(item.genreId));
    if (item.trackNumber) formData.set("track_number", String(item.trackNumber));
    if (item.coverFile) formData.set("cover_image", item.coverFile);

    const task = uploadFormData<UploadSong>("/studio/songs", formData, {
      onProgress: (progress) => updateAlbumItem(item.id, { progress }),
    });
    uploadTasks.current.set(item.id, task);

    try {
      const result = await task.promise;
      updateAlbumItem(item.id, {
        status: "success",
        result,
        progress: { loaded: item.file.size, total: item.file.size, percent: 100 },
      });
      setAlbumDetail((current) => current ? {
        ...current,
        songs: [...(current.songs ?? []).filter((song) => song.id !== result.id), result],
        songs_count: Math.max(current.songs_count, (current.songs?.length ?? 0) + 1),
      } : current);
    } catch (error) {
      if (error instanceof ApiError && error.errors.album_id?.[0]) {
        setAlbumError(error.errors.album_id[0]);
      }
      updateAlbumItem(item.id, {
        status: error instanceof UploadCanceledError ? "canceled" : "failed",
        error: error instanceof UploadCanceledError ? error.message : friendlyError(error),
        validationErrors: error instanceof ApiError
          ? apiValidationErrors(error)
          : item.validationErrors,
      });
    } finally {
      if (uploadTasks.current.get(item.id) === task) {
        uploadTasks.current.delete(item.id);
      }
    }
  };

  const retryAlbumItem = async (item: SongItem) => {
    if (
      runningQueueRef.current
      || albumCreationRef.current
      || albumLoadPending.current
      || !selectedAlbumId
      || !albumDetail
      || !limits
    ) return;

    if (!item.duration) {
      updateAlbumItem(item.id, { status: "reading", error: null });
      await readItemMetadata(item, updateAlbumItem);
      return;
    }

    const targetAlbumId = selectedAlbumId;
    const validatedItems = validateAlbumQueueItems(
      assignAutomaticTracks(albumItems, albumDetail),
      albumDetail,
      limits,
    );
    const validatedItem = validatedItems.find((entry) => entry.id === item.id);
    setAlbumItems(validatedItems);
    if (!validatedItem || !isQueueItemUploadable({ ...validatedItem, error: null })) return;

    runningQueueRef.current = true;
    setRunningQueue(true);
    try {
      await uploadAlbumItem(validatedItem, targetAlbumId);
    } finally {
      runningQueueRef.current = false;
      setRunningQueue(false);
    }
  };

  const startAlbumQueue = async () => {
    if (
      !selectedAlbumId
      || !albumDetail
      || !limits
      || albumLoadPending.current
      || runningQueueRef.current
      || albumCreationRef.current
    ) return;
    const targetAlbumId = selectedAlbumId;
    const validated = validateAlbumQueueItems(
      assignAutomaticTracks(albumItems, albumDetail),
      albumDetail,
      limits,
    );
    const prepared = validated.map((item) => {
      if (
        item.duration
        && (item.status === "ready" || item.status === "failed" || item.status === "canceled")
      ) {
        const candidate = { ...item, error: null };
        if (isQueueItemUploadable(candidate)) {
          return { ...candidate, status: "queued" as const };
        }
        if (item.status === "failed" || item.status === "canceled") {
          return { ...item, status: "ready" as const, error: null };
        }
      }
      return item;
    });
    const work = prepared.filter((item) => item.status === "queued");

    setAlbumItems(prepared);
    if (work.length === 0) return;
    runningQueueRef.current = true;
    setRunningQueue(true);
    let cursor = 0;
    const worker = async () => {
      while (cursor < work.length) {
        const item = work[cursor];
        cursor += 1;
        await uploadAlbumItem(item, targetAlbumId);
      }
    };

    try {
      await Promise.all([worker(), worker()]);
    } finally {
      runningQueueRef.current = false;
      setRunningQueue(false);
    }
  };

  const resetSingle = () => {
    if (singleItem) {
      metadataControllers.current.get(singleItem.id)?.abort();
      uploadTasks.current.get(singleItem.id)?.cancel();
    }
    setSingleItem(null);
    setSingleCover(null);
    setSingleCoverError(null);
    setSingleFieldErrors({});
  };

  if (initialLoading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-text-secondary">
        <LoaderCircle className="animate-spin" size={20} /> Memuat konfigurasi upload…
      </div>
    );
  }

  if (initialError) {
    return (
      <GlassSurface className="rounded-2xl p-6 text-center">
        <p className="text-red-400">{initialError}</p>
        <button type="button" onClick={() => window.location.reload()} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border-subtle px-4 py-2 text-sm">
          <RotateCcw size={16} /> Coba Lagi
        </button>
      </GlassSurface>
    );
  }

  if (!dashboard?.artist || !limits) {
    return (
      <GlassSurface className="rounded-2xl p-6 text-center">
        <Music2 className="mx-auto mb-3 text-accent-magenta" size={32} />
        <h2 className="font-display text-xl font-semibold">Lengkapi profil Artist</h2>
        <p className="mt-2 text-sm text-text-secondary">Profil Artist diperlukan sebelum album dan musik dapat diunggah.</p>
        <Link href="/studio/profile" className="mt-5 inline-flex rounded-xl bg-accent-magenta px-4 py-2 text-sm font-medium text-white">Buka Profil Artist</Link>
      </GlassSurface>
    );
  }

  return (
    <div className="space-y-6">
      <GlassSurface className="rounded-2xl p-2">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Jenis upload musik">
          <button
            type="button"
            disabled={isSingleBusy || runningQueue}
            onClick={() => setMode("single")}
            aria-pressed={mode === "single"}
            className={`rounded-xl px-4 py-3 text-sm font-medium transition-colors ${mode === "single" ? "bg-accent-magenta text-white" : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"}`}
          >
            <Music2 className="mr-2 inline" size={17} /> Upload Single
          </button>
          <button
            type="button"
            disabled={isSingleBusy || runningQueue}
            onClick={() => setMode("album")}
            aria-pressed={mode === "album"}
            className={`rounded-xl px-4 py-3 text-sm font-medium transition-colors ${mode === "album" ? "bg-accent-magenta text-white" : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"}`}
          >
            <Layers3 className="mr-2 inline" size={17} /> Tambah ke Album
          </button>
        </div>
      </GlassSurface>

      <p className="text-sm text-text-secondary">
        Artist diambil otomatis dari akun: <strong className="text-text-primary">{dashboard.artist.name}</strong>
      </p>

      {mode === "single" ? (
        <GlassSurface className="space-y-5 rounded-2xl p-5 md:p-6">
          <AudioDropzone
            description={`${limits.audio.extensions.map((extension) => extension.toUpperCase()).join(", ")} · maksimum ${limits.audio.max_mb} MB`}
            accept={AUDIO_ACCEPT}
            disabled={isSingleBusy}
            error={singleFieldErrors.file_path?.[0]}
            onFiles={selectSingleFile}
          />

          {singleItem && (
            <>
              <UploadProgress
                item={singleItem}
                onCancel={singleItem.status === "uploading" ? () => uploadTasks.current.get(singleItem.id)?.cancel() : undefined}
                onRetry={(singleItem.status === "failed" || singleItem.status === "canceled")
                  && !hasUploadValidationErrors(singleItem) ? () => {
                  if (singleItem.duration) {
                    void uploadSingle();
                  } else {
                    setSingleItem((current) => current ? { ...current, status: "reading", error: null } : current);
                    void readItemMetadata(singleItem, (id, changes) => {
                      setSingleItem((current) => current?.id === id ? { ...current, ...changes } : current);
                    });
                  }
                  } : undefined}
                onRemove={singleItem.status !== "uploading" ? resetSingle : undefined}
              />

              {singleItem.status !== "success" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="space-y-1.5 md:col-span-2">
                    <span className="block text-sm font-medium">Judul</span>
                    <input
                      value={singleItem.title}
                      required
                      maxLength={255}
                      disabled={isSingleBusy}
                      aria-invalid={Boolean(singleFieldErrors.title?.length)}
                      aria-describedby={singleFieldErrors.title?.length ? `${singleFieldsId}-title-error` : undefined}
                      onChange={(event) => {
                        const title = event.target.value;
                        setSingleItem((item) => item ? { ...item, title } : item);
                        setSingleFieldErrors((current) => {
                          const next = clearFieldError(current, "title");
                          return title.trim() ? next : { ...next, title: ["Judul wajib diisi."] };
                        });
                      }}
                      className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta disabled:opacity-50"
                    />
                    {singleFieldErrors.title?.[0] && <span id={`${singleFieldsId}-title-error`} role="alert" className="text-sm text-red-400">{singleFieldErrors.title[0]}</span>}
                  </label>
                  <label className="space-y-1.5">
                    <span className="block text-sm font-medium">Genre</span>
                    <select
                      value={singleGenreId ?? ""}
                      required
                      disabled={isSingleBusy}
                      aria-invalid={Boolean(singleFieldErrors.genre_id?.length)}
                      aria-describedby={singleFieldErrors.genre_id?.length ? `${singleFieldsId}-genre-error` : undefined}
                      onChange={(event) => {
                        setSingleGenreId(event.target.value ? Number(event.target.value) : null);
                        setSingleFieldErrors((current) => clearFieldError(current, "genre_id"));
                      }}
                      className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta"
                    >
                      <option value="">Pilih genre</option>
                      {genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}
                    </select>
                    {singleFieldErrors.genre_id?.[0] && <span id={`${singleFieldsId}-genre-error`} role="alert" className="text-sm text-red-400">{singleFieldErrors.genre_id[0]}</span>}
                  </label>
                  <label className="space-y-1.5">
                    <span className="block text-sm font-medium">Cover</span>
                    <input
                      type="file"
                      aria-required="true"
                      accept={COVER_ACCEPT}
                      disabled={isSingleBusy}
                      aria-invalid={Boolean(singleCoverError || singleFieldErrors.cover_image?.length)}
                      aria-describedby={`${singleFieldsId}-cover-help${singleCoverError || singleFieldErrors.cover_image?.length ? ` ${singleFieldsId}-cover-error` : ""}`}
                      onChange={(event) => {
                        selectSingleCover(event.target.files?.[0] ?? null);
                        event.target.value = "";
                      }}
                      className="block w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-accent-magenta/10 file:px-3 file:py-2 file:text-accent-magenta"
                    />
                    <span id={`${singleFieldsId}-cover-help`} className="block text-xs text-text-secondary">JPEG, PNG, GIF, atau WebP · maksimum {limits.cover.max_mb} MB</span>
                    {(singleCoverError || singleFieldErrors.cover_image?.[0]) && <span id={`${singleFieldsId}-cover-error`} role="alert" className="text-sm text-red-400">{singleCoverError ?? singleFieldErrors.cover_image?.[0]}</span>}
                  </label>
                  <button
                    type="button"
                    disabled={isSingleBusy || !singleItem.title.trim() || !singleItem.duration || !singleGenreId || !singleCover || Boolean(singleCoverError)}
                    onClick={() => void uploadSingle()}
                    className="rounded-xl bg-accent-magenta px-4 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 md:col-span-2"
                  >
                    Simpan Single
                  </button>
                </div>
              )}

              {singleItem.status === "success" && singleItem.result && (
                <div className="rounded-xl border border-green-400/30 bg-green-400/10 p-4">
                  <div className="flex items-center gap-2 font-medium text-green-400"><CheckCircle2 size={18} /> Single berhasil disimpan</div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={`/album/${singleItem.result.album.id}`} className="rounded-xl bg-accent-magenta px-4 py-2 text-sm font-medium text-white">Lihat Lagu</Link>
                    <button type="button" onClick={resetSingle} className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-medium">Upload Lagi</button>
                  </div>
                </div>
              )}
            </>
          )}
        </GlassSurface>
      ) : (
        <GlassSurface className="space-y-5 rounded-2xl p-5 md:p-6">
          <AlbumPicker albums={albums} value={selectedAlbumId} loading={albumLoading} disabled={runningQueue} error={albumError} onChange={(id) => void loadAlbum(id)} />
          <CreateAlbumInline
            genres={genres}
            coverMaxMb={limits.cover.max_mb}
            disabled={runningQueue}
            onCreate={async (formData) => {
              if (runningQueueRef.current || albumCreationRef.current) {
                throw new ApiError("Album belum dapat dibuat saat proses lain masih berjalan.", {}, 409);
              }
              albumCreationRef.current = true;
              setAlbumCreationBusy(true);
              try {
                return await api<UploadAlbum>("/studio/albums", { method: "POST", formData });
              } finally {
                albumCreationRef.current = false;
                setAlbumCreationBusy(false);
              }
            }}
            onCreated={(album) => {
              setAlbums((current) => [album, ...current.filter((entry) => entry.id !== album.id)]);
              void loadAlbum(album.id);
            }}
          />
          <AudioDropzone
            label="File audio album"
            description={`${limits.audio.extensions.map((extension) => extension.toUpperCase()).join(", ")} · maksimum ${limits.audio.max_mb} MB per file`}
            accept={AUDIO_ACCEPT}
            multiple
            disabled={!selectedAlbumId || !albumDetail || runningQueue}
            error={dropError}
            onFiles={addAlbumFiles}
          />

          {albumItems.length > 0 && (
            <div className="space-y-4">
              {albumItems.map((item, index) => (
                <div key={item.id} className="space-y-3 rounded-2xl border border-border-subtle p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs tabular-nums text-text-secondary">Urutan {index + 1}</span>
                    <div className="flex gap-1">
                      <button type="button" disabled={runningQueue || index === 0} onClick={() => reorderAlbumItem(index, index - 1)} aria-label={`Naikkan ${item.title}`} className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated disabled:opacity-30"><ArrowUp size={16} /></button>
                      <button type="button" disabled={runningQueue || index === albumItems.length - 1} onClick={() => reorderAlbumItem(index, index + 1)} aria-label={`Turunkan ${item.title}`} className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated disabled:opacity-30"><ArrowDown size={16} /></button>
                    </div>
                  </div>
                  <UploadProgress
                    item={item}
                    onCancel={item.status === "uploading" ? () => uploadTasks.current.get(item.id)?.cancel() : undefined}
                    onRetry={!runningQueue
                      && !hasRetryBlockingValidationErrors(item)
                      && (item.status === "failed" || item.status === "canceled") ? () => {
                      if (runningQueueRef.current) return;
                      void retryAlbumItem(item);
                      } : undefined}
                    onRemove={!runningQueue && item.status !== "uploading" ? () => removeAlbumItem(item.id) : undefined}
                  />
                  {item.status !== "success" && (
                    <>
                      <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Judul</span>
                        <input
                          value={item.title}
                          maxLength={255}
                          disabled={runningQueue || item.status === "uploading"}
                          aria-invalid={Boolean(item.validationErrors?.title)}
                          aria-describedby={item.validationErrors?.title ? `${item.id}-title-error` : undefined}
                          onChange={(event) => {
                            if (runningQueueRef.current) return;
                            const title = event.target.value;
                            setAlbumItems((items) => items.map((entry) => entry.id === item.id ? {
                              ...entry,
                              title,
                              validationErrors: {
                                ...entry.validationErrors,
                                title: !title.trim()
                                  ? "Judul wajib diisi."
                                  : title.length > 255
                                    ? "Judul maksimal 255 karakter."
                                    : undefined,
                              },
                            } : entry));
                          }}
                          className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 outline-none focus:border-accent-magenta disabled:opacity-50"
                        />
                        {item.validationErrors?.title && <span id={`${item.id}-title-error`} role="alert" className="text-sm text-red-400">{item.validationErrors.title}</span>}
                      </label>
                      <SongAdvancedFields
                        genres={genres}
                        genreId={item.genreId}
                        trackNumber={item.trackNumber}
                        coverFile={item.coverFile}
                        coverError={item.validationErrors?.cover}
                        genreError={item.validationErrors?.genre}
                        trackError={item.validationErrors?.trackNumber}
                        coverMaxMb={limits.cover.max_mb}
                        disabled={runningQueue || item.status === "uploading"}
                        onGenreChange={(genreId) => {
                          if (runningQueueRef.current) return;
                          updateAlbumItem(item.id, {
                            genreId,
                            validationErrors: { ...item.validationErrors, genre: undefined },
                          });
                        }}
                        onTrackChange={(trackNumber) => {
                          if (runningQueueRef.current || !albumDetail) return;
                          setAlbumItems((items) => validateAlbumQueueItems(
                            assignAutomaticTracks(items.map((entry) => entry.id === item.id ? {
                              ...entry,
                              trackNumber,
                              trackNumberSource: trackNumber !== undefined ? "manual" : "auto",
                              validationErrors: { ...entry.validationErrors, trackNumber: undefined },
                            } : entry), albumDetail),
                            albumDetail,
                            limits,
                          ));
                        }}
                        onCoverChange={(coverFile) => {
                          if (runningQueueRef.current) return;
                          const error = coverFile ? validateFile(coverFile, limits.cover, "Cover") : null;
                          updateAlbumItem(item.id, {
                            coverFile,
                            validationErrors: { ...item.validationErrors, cover: error ?? undefined },
                          });
                        }}
                      />
                    </>
                  )}
                </div>
              ))}
              <button
                type="button"
                disabled={runningQueue || albumCreationBusy || albumItems.some((item) => item.status === "reading") || !albumItems.some((item) => item.status !== "success" && item.duration)}
                onClick={() => void startAlbumQueue()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent-magenta px-4 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {runningQueue && <LoaderCircle className="animate-spin" size={18} />}
                {runningQueue ? "Mengunggah antrean…" : "Upload Semua"}
              </button>
            </div>
          )}
        </GlassSurface>
      )}
    </div>
  );
}
