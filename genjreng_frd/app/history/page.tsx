"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Clock, Music, RefreshCw } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import { apiPaginated, ApiError } from "@/lib/api";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { usePlayerStore, type PlayerSong } from "@/store/playerStore";
import type { PaginationMeta } from "@/types/api";

interface HistoryEntry {
  id: number;
  song: {
    id: number;
    title: string;
    stream_url: string;
    cover_image: string | null;
  };
  played_at: string;
}

/**
 * Format an ISO timestamp as relative time (e.g. "2 jam lalu").
 */
function relativeTime(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diff = Math.max(0, now - then);

  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "Baru saja";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} bulan lalu`;
  const years = Math.floor(months / 12);
  return `${years} tahun lalu`;
}

function HistorySkeleton() {
  return (
    <div className="flex flex-col gap-3 animate-pulse">
      <div className="h-10 w-1/3 rounded-xl bg-bg-elevated" />
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-14 rounded-xl bg-bg-elevated" />
      ))}
    </div>
  );
}

export default function HistoryPage() {
  const { isAuthenticated } = useRequireAuth();
  const [items, setItems] = useState<HistoryEntry[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playSong = usePlayerStore((s) => s.playSong);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const fetchPage = useCallback(
    async (page: number, append = false) => {
      if (!isAuthenticated) return;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");
      try {
        const res = await apiPaginated<HistoryEntry[]>(`/history?page=${page}`);
        setItems((prev) => (append ? [...prev, ...res.data] : res.data));
        setMeta(res.meta);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "Gagal memuat riwayat pemutaran."
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [isAuthenticated]
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    const timer = window.setTimeout(() => void fetchPage(1), 0);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated, fetchPage]);

  function handlePlay(entry: HistoryEntry) {
    const song = entry.song;
    if (currentSong?.id === song.id) {
      togglePlay();
      return;
    }
    const playerSong: PlayerSong = {
      id: song.id,
      title: song.title,
      duration: 0,
      track_number: 0,
      play_count: 0,
      stream_url: song.stream_url,
      cover_image: song.cover_image,
    };
    const queue: PlayerSong[] = items.map((item) => ({
      id: item.song.id,
      title: item.song.title,
      duration: 0,
      track_number: 0,
      play_count: 0,
      stream_url: item.song.stream_url,
      cover_image: item.song.cover_image,
    }));
    playSong(playerSong, queue);
  }

  if (!isAuthenticated || loading) return <HistorySkeleton />;

  if (error) {
    return (
      <GlassSurface className="flex min-h-[50vh] flex-col items-center justify-center gap-4 rounded-2xl p-8 text-center">
        <AlertCircle size={40} className="text-accent-magenta" />
        <h1 className="font-display text-xl font-semibold">Gagal Memuat</h1>
        <p className="text-sm text-text-secondary">{error}</p>
        <button
          type="button"
          onClick={() => void fetchPage(1)}
          className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm text-white"
        >
          <RefreshCw size={15} /> Coba Lagi
        </button>
      </GlassSurface>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-accent-orange to-accent-purple">
          <Clock size={24} className="text-white" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            Riwayat Pemutaran
          </h1>
          <p className="text-sm text-text-secondary">
            {meta?.total ?? items.length} entri
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <GlassSurface className="rounded-2xl p-10 text-center text-sm text-text-secondary">
          Belum ada riwayat pemutaran.
        </GlassSurface>
      ) : (
        <div className="flex flex-col">
          {/* Header row */}
          <div className="grid grid-cols-[2rem_1fr_auto] md:grid-cols-[2rem_1fr_10rem] items-center gap-3
                          px-3 py-2 text-xs font-medium text-text-secondary uppercase tracking-wider
                          border-b border-border-subtle">
            <span className="text-center">#</span>
            <span>Judul</span>
            <span className="hidden md:block text-right">Diputar</span>
          </div>

          {items.map((entry, idx) => {
            const isActive = currentSong?.id === entry.song.id;
            const isThisPlaying = isActive && isPlaying;
            return (
              <div
                key={`${entry.id}-${idx}`}
                className={`group grid grid-cols-[2rem_1fr_auto] md:grid-cols-[2rem_1fr_10rem]
                            items-center gap-3 px-3 py-2.5 rounded-lg
                            transition-colors duration-100
                            ${isActive ? "bg-bg-elevated" : "hover:bg-bg-elevated"}`}
              >
                {/* Number / play */}
                <button
                  type="button"
                  onClick={() => handlePlay(entry)}
                  className="w-8 h-8 flex items-center justify-center rounded-full
                             text-text-secondary hover:text-text-primary cursor-pointer"
                  aria-label={isThisPlaying ? `Pause ${entry.song.title}` : `Play ${entry.song.title}`}
                >
                  {isActive ? (
                    <Music size={14} className="text-accent-magenta" />
                  ) : (
                    <span className="text-xs font-mono tabular-nums">{idx + 1}</span>
                  )}
                </button>

                {/* Title */}
                <p className={`text-sm font-medium truncate ${isActive ? "text-accent-magenta" : "text-text-primary"}`}>
                  {entry.song.title}
                </p>

                {/* Relative time (desktop) */}
                <span className="hidden md:block text-right text-xs font-mono tabular-nums text-text-secondary">
                  {relativeTime(entry.played_at)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Load more */}
      {meta && meta.current_page < meta.last_page && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void fetchPage(meta.current_page + 1, true)}
            className="rounded-xl border border-border-subtle px-6 py-2.5 text-sm font-medium
                       text-text-secondary hover:text-text-primary hover:bg-bg-elevated
                       transition-colors disabled:opacity-50"
          >
            {loadingMore ? "Memuat..." : "Muat Lebih Banyak"}
          </button>
        </div>
      )}
    </div>
  );
}
