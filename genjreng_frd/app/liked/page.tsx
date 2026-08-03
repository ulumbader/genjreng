"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Heart, Music, RefreshCw } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import LikeButton from "@/components/LikeButton";
import { apiPaginated, ApiError } from "@/lib/api";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { usePlayerStore, type PlayerSong } from "@/store/playerStore";
import type { PaginationMeta } from "@/types/api";

interface LikedSong {
  id: number;
  song: {
    id: number;
    title: string;
    stream_url: string;
    cover_image: string | null;
  };
  created_at: string;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function LikedSkeleton() {
  return (
    <div className="flex flex-col gap-3 animate-pulse">
      <div className="h-10 w-1/3 rounded-xl bg-bg-elevated" />
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-14 rounded-xl bg-bg-elevated" />
      ))}
    </div>
  );
}

export default function LikedSongsPage() {
  const { isAuthenticated } = useRequireAuth();
  const [items, setItems] = useState<LikedSong[]>([]);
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
        const res = await apiPaginated<LikedSong[]>(`/likes?page=${page}`);
        setItems((prev) => (append ? [...prev, ...res.data] : res.data));
        setMeta(res.meta);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "Gagal memuat lagu yang disukai."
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

  function handlePlay(liked: LikedSong) {
    const song = liked.song;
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

  if (!isAuthenticated || loading) return <LikedSkeleton />;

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
        <div className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-accent-magenta to-accent-purple">
          <Heart size={24} className="text-white" fill="white" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            Liked Songs
          </h1>
          <p className="text-sm text-text-secondary">
            {meta?.total ?? items.length} lagu
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <GlassSurface className="rounded-2xl p-10 text-center text-sm text-text-secondary">
          Belum ada lagu yang kamu sukai.
        </GlassSurface>
      ) : (
        <div className="flex flex-col">
          {/* Header row */}
          <div className="grid grid-cols-[2rem_1fr_auto] md:grid-cols-[2rem_1fr_8rem_auto] items-center gap-3
                          px-3 py-2 text-xs font-medium text-text-secondary uppercase tracking-wider
                          border-b border-border-subtle">
            <span className="text-center">#</span>
            <span>Judul</span>
            <span className="hidden md:block text-right">Tanggal Like</span>
            <span className="w-10" />
          </div>

          {items.map((item, idx) => {
            const isActive = currentSong?.id === item.song.id;
            const isThisPlaying = isActive && isPlaying;
            return (
              <div
                key={item.id}
                className={`group grid grid-cols-[2rem_1fr_auto] md:grid-cols-[2rem_1fr_8rem_auto]
                            items-center gap-3 px-3 py-2.5 rounded-lg
                            transition-colors duration-100
                            ${isActive ? "bg-bg-elevated" : "hover:bg-bg-elevated"}`}
              >
                {/* Number / play */}
                <button
                  type="button"
                  onClick={() => handlePlay(item)}
                  className="w-8 h-8 flex items-center justify-center rounded-full
                             text-text-secondary hover:text-text-primary cursor-pointer"
                  aria-label={isThisPlaying ? `Pause ${item.song.title}` : `Play ${item.song.title}`}
                >
                  {isActive ? (
                    <Music size={14} className="text-accent-magenta" />
                  ) : (
                    <span className="text-xs font-mono tabular-nums">{idx + 1}</span>
                  )}
                </button>

                {/* Title */}
                <p className={`text-sm font-medium truncate ${isActive ? "text-accent-magenta" : "text-text-primary"}`}>
                  {item.song.title}
                </p>

                {/* Date (desktop) */}
                <span className="hidden md:block text-right text-xs text-text-secondary">
                  {fmtDate(item.created_at)}
                </span>

                {/* Like button */}
                <div className="flex justify-end w-10">
                  <LikeButton songId={item.song.id} />
                </div>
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
