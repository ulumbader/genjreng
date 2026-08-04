"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  FastForward,
  Pause,
  Play,
  Rewind,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Activity,
} from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import LiquidDistortionLayer from "@/components/LiquidDistortionLayer";
import LikeButton from "@/components/LikeButton";
import { usePlayerStore } from "@/store/playerStore";
import { mediaUrl } from "@/lib/mediaUrl";

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

function fmtTime(secs: number): string {
  if (!isFinite(secs) || secs < 0) return "0:00";
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

type LayerStatus = "entering" | "active" | "exiting";

function useTransitions(imageUrl: string | undefined) {
  const [layers, setLayers] = useState<{ id: string; url: string; status: LayerStatus }[]>([]);

  useEffect(() => {
    let activationTimer: number | undefined;
    const transitionTimer = window.setTimeout(() => {
      if (!imageUrl) {
        setLayers([]);
        return;
      }

      const id = Math.random().toString();
      setLayers((prev) => {
        const next = prev.map((p) => ({ ...p, status: "exiting" as LayerStatus }));
        return [...next, { id, url: imageUrl, status: "entering" as LayerStatus }].slice(-2);
      });

      activationTimer = window.setTimeout(() => {
        setLayers((prev) =>
          prev.map((layer) =>
            layer.id === id ? { ...layer, status: "active" as LayerStatus } : layer
          )
        );
      }, 50);
    }, 0);

    return () => {
      window.clearTimeout(transitionTimer);
      if (activationTimer !== undefined) window.clearTimeout(activationTimer);
    };
  }, [imageUrl]);

  return layers;
}

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

interface NowPlayingViewProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Full-screen Now Playing overlay.
 *
 * Background: cover art enlarged & heavily blurred, with
 * LiquidDistortionLayer applied so colors "flow" (AGENTS.md §5.3).
 *
 * Controls sit on top of a glass-surface panel — no distortion on
 * text/buttons (§5.3 point 4).
 *
 * Accessible: Escape to close, basic focus trap via focusTrapRef.
 */
export default function NowPlayingView({ open, onClose }: NowPlayingViewProps) {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const isShuffleEnabled = usePlayerStore((s) => s.isShuffleEnabled);
  const queueLength = usePlayerStore((s) => s.queue.length);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const previous = usePlayerStore((s) => s.previous);
  const seek = usePlayerStore((s) => s.seek);
  const seekBy = usePlayerStore((s) => s.seekBy);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const isBeatVisualizerEnabled = usePlayerStore((s) => s.isBeatVisualizerEnabled);
  const toggleBeatVisualizer = usePlayerStore((s) => s.toggleBeatVisualizer);

  const containerRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const volumePercent = volume * 100;

  const coverImage = mediaUrl(currentSong?.cover_image ?? currentSong?.album?.cover_image);
  const coverLayers = useTransitions(coverImage);
  const title = currentSong?.title ?? "Tidak ada lagu";
  const artistName = currentSong?.artist?.name ?? "—";
  const artistId = currentSong?.artist?.id;
  const albumTitle = currentSong?.album?.title;
  const albumId = currentSong?.album?.id;

  const PlayPauseIcon = isPlaying ? Pause : Play;
  const VolumeIcon = volume === 0 ? VolumeX : Volume2;

  /* ---- Focus trap ---- */
  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement;
      // Delay to allow CSS transition to finish
      requestAnimationFrame(() => containerRef.current?.focus());
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  /* ---- Escape key ---- */
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      // Basic focus trap: Tab cycles within the overlay
      if (e.key === "Tab") {
        const container = containerRef.current;
        if (!container) return;
        const focusable = container.querySelectorAll<HTMLElement>(
          'button, a, [tabindex]:not([tabindex="-1"]), input'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  /* ---- Prevent body scroll when open ---- */
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Now Playing"
      aria-modal="true"
      className={`fixed inset-0 z-[100] flex flex-col
                  transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]
                  ${open
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-full pointer-events-none"
        }`}
    >
      {/* ===== Background: blurred cover + liquid distortion ===== */}
      <div className="absolute inset-0 overflow-hidden bg-bg-base" aria-hidden="true">
        {/* Base dark overlay */}
        <div className="absolute inset-0 bg-bg-base/60 z-0" />

        {/* Parallax Background Layers */}
        {coverLayers.map((layer) => {
          let bgTransform = "";
          if (layer.status === 'entering') bgTransform = "opacity-0 scale-125";
          else if (layer.status === 'active') bgTransform = "opacity-100 scale-110";
          else if (layer.status === 'exiting') bgTransform = "opacity-0 scale-100";

          return (
            <div
              key={`bg-${layer.id}`}
              className={`absolute inset-0 transition-all duration-[2000ms] ease-[cubic-bezier(0.16,1,0.3,1)] z-[1] ${bgTransform}`}
            >
              <img
                src={layer.url}
                alt=""
                className="absolute inset-0 w-full h-full object-cover blur-[80px] saturate-150 opacity-70"
              />
              <LiquidDistortionLayer
                id={`now-playing-bg-${layer.id}`}
                imageUrl={layer.url}
                className="absolute inset-0 z-[2] opacity-50 w-full h-full"
              />
            </div>
          );
        })}

        {/* Top gradient for readability */}
        <div className="absolute inset-0 z-[3] bg-gradient-to-b from-bg-base/80 via-transparent to-bg-base/90 pointer-events-none" />
      </div>

      {/* ===== Content on glass surface ===== */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-4 sm:py-8 overflow-y-auto">
        {/* Close button */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Now Playing"
            className="p-2 rounded-full text-text-secondary hover:text-text-primary
                       hover:bg-bg-elevated/50 transition-colors cursor-pointer"
          >
            <ChevronDown size={28} />
          </button>
          <span className="text-xs uppercase tracking-widest text-text-secondary font-medium">
            Now Playing
          </span>
          <div className="w-11" /> {/* Spacer for centering */}
        </div>

        {/* Cover art */}
        <div className="relative mt-12 sm:mt-16 mb-3 sm:mb-6 mx-auto aspect-square" style={{ perspective: "1000px", width: "min(100%, 24rem, 45vh)" }}>
          {coverLayers.length > 0 ? (
            coverLayers.map((layer) => {
              let transformClass = "";
              if (layer.status === 'entering') transformClass = "opacity-0 scale-[1.15] translate-y-8 blur-[8px]";
              else if (layer.status === 'active') transformClass = "opacity-100 scale-100 translate-y-0 blur-0";
              else if (layer.status === 'exiting') transformClass = "opacity-0 scale-[0.85] -translate-y-8 blur-[12px]";

              return (
                <div
                  key={`glass-${layer.id}`}
                  className={`absolute inset-0 transition-all duration-[2000ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${transformClass}`}
                >
                  <GlassSurface className="w-full h-full rounded-3xl overflow-hidden shadow-2xl">
                    <img
                      src={layer.url}
                      alt={title}
                      className="w-full h-full object-cover"
                    />
                  </GlassSurface>
                </div>
              );
            })
          ) : (
            <GlassSurface className="absolute inset-0 w-full h-full rounded-3xl overflow-hidden shadow-2xl flex items-center justify-center bg-bg-elevated">
              <Play size={64} className="text-text-secondary/30" />
            </GlassSurface>
          )}
        </div>

        {/* Track info */}
        <div className="w-full max-w-sm text-center mb-3 sm:mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-text-primary truncate">
            {title}
          </h1>
          <div className="mt-1 flex items-center justify-center gap-1.5 text-sm text-text-secondary flex-wrap">
            {artistId ? (
              <Link
                href={`/artist/${artistId}`}
                onClick={onClose}
                className="hover:text-accent-magenta transition-colors"
              >
                {artistName}
              </Link>
            ) : (
              <span>{artistName}</span>
            )}
            {albumTitle && (
              <>
                <span className="text-text-secondary/40">•</span>
                {albumId ? (
                  <Link
                    href={`/album/${albumId}`}
                    onClick={onClose}
                    className="hover:text-accent-orange transition-colors truncate max-w-[200px]"
                  >
                    {albumTitle}
                  </Link>
                ) : (
                  <span className="truncate max-w-[200px]">{albumTitle}</span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full max-w-sm mb-3 sm:mb-6">
          <input
            type="range"
            min={0}
            max={Math.max(duration, 0)}
            step="any"
            value={duration > 0 ? Math.min(currentTime, duration) : 0}
            onChange={(event) => seek(Number(event.currentTarget.value))}
            disabled={!currentSong || duration <= 0}
            className="player-slider player-slider-lg w-full"
            aria-label="Seek"
            style={{ background: `linear-gradient(to right, var(--accent-magenta) 0 ${progressPercent}%, var(--border-subtle) ${progressPercent}% 100%)` }}
          />
          <div className="flex justify-between mt-1.5 text-xs font-mono tabular-nums text-text-secondary">
            <span>{fmtTime(currentTime)}</span>
            <span>{fmtTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3 sm:gap-5 mb-3 sm:mb-6">
          <button
            type="button"
            aria-label={isShuffleEnabled ? "Nonaktifkan shuffle" : "Aktifkan shuffle"}
            aria-pressed={isShuffleEnabled}
            onClick={toggleShuffle}
            disabled={queueLength < 2}
            className={`${isShuffleEnabled ? "text-accent-magenta" : "text-text-secondary hover:text-text-primary"}
                       transition-colors cursor-pointer disabled:opacity-40`}
          >
            <Shuffle size={22} />
          </button>
          <button
            type="button"
            aria-label="Previous"
            onClick={previous}
            disabled={!currentSong}
            className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-40"
          >
            <SkipBack size={28} />
          </button>
          <button
            type="button"
            aria-label="Mundur 10 detik"
            onClick={() => seekBy(-10)}
            disabled={!currentSong}
            className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-40"
          >
            <Rewind size={22} />
          </button>
          <button
            type="button"
            aria-label={isPlaying ? "Pause" : "Play"}
            onClick={togglePlay}
            disabled={!currentSong}
            className="w-16 h-16 rounded-full bg-text-primary text-bg-base
                       flex items-center justify-center
                       hover:scale-105 active:scale-95 transition-transform
                       cursor-pointer disabled:opacity-40 shadow-lg"
          >
            <PlayPauseIcon size={28} fill="currentColor" />
          </button>
          <button
            type="button"
            aria-label="Maju 10 detik"
            onClick={() => seekBy(10)}
            disabled={!currentSong}
            className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-40"
          >
            <FastForward size={22} />
          </button>
          <button
            type="button"
            aria-label="Next"
            onClick={next}
            disabled={!currentSong}
            className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-40"
          >
            <SkipForward size={28} />
          </button>
        </div>

        {/* Secondary actions: Like + Volume */}
        <div className="flex items-center gap-6 w-full max-w-sm">
          {/* Like */}
          {currentSong && (
            <LikeButton songId={currentSong.id} size={22} />
          )}

          {/* Beat Visualizer Toggle */}
          <button
            type="button"
            aria-label={isBeatVisualizerEnabled ? "Nonaktifkan Beat Visualizer" : "Aktifkan Beat Visualizer"}
            aria-pressed={isBeatVisualizerEnabled}
            onClick={toggleBeatVisualizer}
            className={`${isBeatVisualizerEnabled ? "text-accent-magenta" : "text-text-secondary hover:text-text-primary"}
                       transition-colors cursor-pointer`}
          >
            <Activity size={20} />
          </button>

          {/* Volume */}
          <div className="flex items-center gap-2 flex-1">
            <button
              type="button"
              aria-label={volume === 0 ? "Unmute" : "Mute"}
              onClick={() => setVolume(volume === 0 ? 0.75 : 0)}
              className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
            >
              <VolumeIcon size={18} />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(event) => setVolume(Number(event.currentTarget.value))}
              className="player-slider player-slider-lg flex-1"
              aria-label="Volume"
              style={{ background: `linear-gradient(to right, var(--accent-magenta) 0 ${volumePercent}%, var(--border-subtle) ${volumePercent}% 100%)` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
