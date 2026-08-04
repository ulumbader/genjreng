"use client";

/* eslint-disable @next/next/no-img-element */
import { ChevronLeft, ChevronRight, Music2, Pause, Play, Sparkles } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import AddToPlaylistButton from "@/components/AddToPlaylistButton";
import LikeButton from "@/components/LikeButton";
import {
  dedupeSongs,
  hasSameSongOrder,
  recommendationSongToPlayerSong,
} from "@/lib/recommendations";
import { mediaUrl } from "@/lib/mediaUrl";
import { useAuthStore } from "@/store/authStore";
import { usePlayerStore } from "@/store/playerStore";
import type { RecommendationReason, RecommendationSong } from "@/types/recommendation";

export interface RecommendationRailItem {
  song: RecommendationSong;
  reason?: RecommendationReason | null;
}

interface RecommendationRailProps {
  title: string;
  subtitle?: string | null;
  items: readonly RecommendationRailItem[];
  /** Marks a queue that must not survive an auth identity change. */
  privateQueue?: boolean;
}

function formatDuration(seconds: number): string {
  const safeSeconds = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = Math.floor(safeSeconds % 60);
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

export default function RecommendationRail({
  title,
  subtitle,
  items,
  privateQueue = false,
}: RecommendationRailProps) {
  const headingId = useId();
  const token = useAuthStore((state) => state.token);
  const currentSong = usePlayerStore((state) => state.currentSong);
  const currentQueue = usePlayerStore((state) => state.queue);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const playSong = usePlayerStore((state) => state.playSong);
  const togglePlay = usePlayerStore((state) => state.togglePlay);

  const uniqueItems = useMemo(() => {
    const uniqueSongs = dedupeSongs(items.map((item) => item.song));
    const firstItemBySong = new Map<number, RecommendationRailItem>();
    for (const item of items) {
      if (!firstItemBySong.has(item.song.id)) firstItemBySong.set(item.song.id, item);
    }
    return uniqueSongs.map((song) => firstItemBySong.get(song.id) ?? { song });
  }, [items]);

  const queue = useMemo(
    () => uniqueItems.map((item) => recommendationSongToPlayerSong(item.song, mediaUrl)),
    [uniqueItems],
  );
  const hasReasons = uniqueItems.some((item) => item.reason);

  const scrollRef = useRef<HTMLUListElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 1);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", checkScroll, { passive: true });
    const ro = new ResizeObserver(checkScroll);
    ro.observe(el);
    return () => { el.removeEventListener("scroll", checkScroll); ro.disconnect(); };
  }, [checkScroll, uniqueItems]);

  function scrollBy(dir: -1 | 1) {
    scrollRef.current?.scrollBy({ left: dir * scrollRef.current.clientWidth * 0.75, behavior: "smooth" });
  }

  if (uniqueItems.length === 0) return null;

  function handlePlay(song: RecommendationSong) {
    const selected = queue.find((queuedSong) => queuedSong.id === song.id);
    if (!selected) return;

    if (currentSong?.id === song.id && hasSameSongOrder(currentQueue, queue)) {
      togglePlay();
      return;
    }

    playSong(selected, queue, privateQueue ? token : null);
  }

  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h2 id={headingId} className="font-display text-xl font-semibold text-text-primary">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 max-w-2xl text-sm leading-5 text-text-secondary">
              {subtitle}
            </p>
          )}
        </div>
        <div className="hidden gap-1.5 lg:flex">
          <button
            type="button"
            aria-label="Geser kiri"
            disabled={!canScrollLeft}
            onClick={() => scrollBy(-1)}
            className="flex size-8 items-center justify-center rounded-full border border-border-subtle bg-bg-elevated text-text-secondary transition-colors hover:bg-bg-base hover:text-text-primary disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="Geser kanan"
            disabled={!canScrollRight}
            onClick={() => scrollBy(1)}
            className="flex size-8 items-center justify-center rounded-full border border-border-subtle bg-bg-elevated text-text-secondary transition-colors hover:bg-bg-base hover:text-text-primary disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <ul
        ref={scrollRef}
        role="list"
        className="scrollbar-hide flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-3 md:gap-4"
      >
        {uniqueItems.map(({ song, reason }) => {
          const artwork = mediaUrl(song.cover_image ?? song.album?.cover_image);
          const active = currentSong?.id === song.id;
          const playing = active && isPlaying;

          return (
            <li
              key={song.id}
              className="w-40 shrink-0 snap-start sm:w-44 md:w-48"
            >
              <article className="flex h-full flex-col">
                <button
                  type="button"
                  onClick={() => handlePlay(song)}
                  aria-label={`${playing ? "Jeda" : "Putar"} ${song.title} oleh ${song.artist.name}`}
                  aria-pressed={playing}
                  className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-border-subtle bg-bg-elevated text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base motion-reduce:transform-none"
                >
                  {artwork ? (
                    <img
                      src={artwork}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none"
                      loading="lazy"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent-purple/20 via-bg-elevated to-accent-magenta/20 text-text-secondary">
                      <Music2 aria-hidden="true" size={34} strokeWidth={1.5} />
                    </span>
                  )}

                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 flex items-center justify-center bg-bg-base/35 transition-opacity ${
                      active ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                    }`}
                  >
                    <span className={`flex size-11 items-center justify-center rounded-full shadow-xl ${
                      active ? "bg-accent-magenta text-white" : "bg-white/90 text-[#08080A]"
                    }`}>
                      {playing
                        ? <Pause size={18} fill="currentColor" />
                        : <Play size={18} fill="currentColor" className="translate-x-px" />}
                    </span>
                  </span>
                </button>

                <div className="flex min-w-0 flex-1 flex-col px-0.5 pt-2.5">
                  <button
                    type="button"
                    onClick={() => handlePlay(song)}
                    aria-label={`${playing ? "Jeda" : "Putar"} ${song.title} oleh ${song.artist.name}`}
                    aria-pressed={playing}
                    className={`truncate rounded-sm text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta ${
                      active ? "text-accent-magenta" : "text-text-primary hover:underline"
                    }`}
                  >
                    {song.title}
                  </button>
                  <p className="mt-0.5 truncate text-xs text-text-secondary">
                    {song.artist.name}
                  </p>

                  {hasReasons && (
                    <p className="mt-2 flex min-h-10 items-start gap-1.5 text-[11px] leading-4 text-text-secondary">
                      {reason ? (
                        <>
                          <Sparkles
                            aria-hidden="true"
                            size={12}
                            className="mt-0.5 shrink-0 text-accent-purple"
                          />
                          <span className="line-clamp-2">{reason.label}</span>
                        </>
                      ) : null}
                    </p>
                  )}

                  <div className="mt-auto flex min-h-8 items-center justify-between gap-1 pt-2">
                    <span className="truncate font-mono text-[10px] tabular-nums text-text-secondary">
                      {song.play_count.toLocaleString("id-ID")} putar {"\u00b7"} {formatDuration(song.duration)}
                    </span>
                    {token && (
                      <div className="flex shrink-0 items-center">
                        <LikeButton songId={song.id} songTitle={song.title} size={15} />
                        <AddToPlaylistButton songId={song.id} songTitle={song.title} />
                      </div>
                    )}
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
