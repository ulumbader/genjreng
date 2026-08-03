"use client";

import { useState } from "react";
import {
  ChevronUp,
  FastForward,
  Maximize2,
  Pause,
  Play,
  Rewind,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import LiquidDistortionLayer from "@/components/LiquidDistortionLayer";
import NowPlayingView from "@/components/NowPlayingView";
import { usePlayerStore } from "@/store/playerStore";
import { mediaUrl } from "@/lib/mediaUrl";

/** Format seconds to m:ss */
function fmtTime(secs: number): string {
  if (!isFinite(secs) || secs < 0) return "0:00";
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Functional player bar connected to playerStore.
 * Desktop: full-width bar fixed bottom with controls, progress, volume, expand button.
 * Mobile: compact mini-bar above BottomTabBar — tap to expand Now Playing.
 *
 * Uses GlassSurface + LiquidDistortionLayer from Stage 2.
 * Mounts NowPlayingView overlay (Stage 11).
 */
export default function PlayerBar() {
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

  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const volumePercent = volume * 100;

  const hasSong = !!currentSong;
  const title = currentSong?.title ?? "Tidak ada lagu diputar";
  const artist = currentSong?.artist?.name ?? "—";
  const coverImage = mediaUrl(currentSong?.cover_image ?? currentSong?.album?.cover_image);

  // Determine LiquidDistortionLayer source
  const liquidProps = coverImage
    ? { imageUrl: coverImage }
    : {};

  const PlayPauseIcon = isPlaying ? Pause : Play;
  const VolumeIcon = volume === 0 ? VolumeX : Volume2;

  return (
    <>
      {/* ===== Now Playing full-screen overlay ===== */}
      <NowPlayingView
        open={nowPlayingOpen}
        onClose={() => setNowPlayingOpen(false)}
      />

      {/* ===== Desktop player bar (≥1024px) ===== */}
      <div className="hidden lg:block fixed bottom-0 left-0 right-0 z-30 h-20">
        <LiquidDistortionLayer id="player-desktop" {...liquidProps} />

        <GlassSurface className="relative z-10 h-full flex items-center px-4 gap-4">
          {/* --- Left: Track info --- */}
          <div className="flex items-center gap-3 w-60 min-w-0">
            {/* Cover art */}
            {coverImage ? (
              <img
                src={coverImage}
                alt={title}
                className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg bg-bg-elevated border border-border-subtle flex-shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium truncate text-text-primary">
                {title}
              </p>
              <p className="text-xs truncate text-text-secondary">{artist}</p>
            </div>
          </div>

          {/* --- Center: Controls + progress --- */}
          <div className="flex-1 flex flex-col items-center gap-1 max-w-xl mx-auto">
            {/* Controls */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={isShuffleEnabled ? "Nonaktifkan shuffle" : "Aktifkan shuffle"}
                aria-pressed={isShuffleEnabled}
                onClick={toggleShuffle}
                disabled={queueLength < 2}
                className={`${isShuffleEnabled ? "text-accent-magenta" : "text-text-secondary hover:text-text-primary"}
                           transition-colors cursor-pointer disabled:opacity-40`}
              >
                <Shuffle size={18} />
              </button>
              <button
                type="button"
                aria-label="Previous"
                onClick={previous}
                disabled={!hasSong}
                className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-40"
              >
                <SkipBack size={20} />
              </button>
              <button
                type="button"
                aria-label="Mundur 10 detik"
                onClick={() => seekBy(-10)}
                disabled={!hasSong}
                className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-40"
              >
                <Rewind size={18} />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? "Pause" : "Play"}
                onClick={togglePlay}
                disabled={!hasSong}
                className="w-9 h-9 rounded-full bg-text-primary text-bg-base
                           flex items-center justify-center
                           hover:scale-105 transition-transform cursor-pointer disabled:opacity-40"
              >
                <PlayPauseIcon size={18} fill="currentColor" />
              </button>
              <button
                type="button"
                aria-label="Maju 10 detik"
                onClick={() => seekBy(10)}
                disabled={!hasSong}
                className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-40"
              >
                <FastForward size={18} />
              </button>
              <button
                type="button"
                aria-label="Next"
                onClick={next}
                disabled={!hasSong}
                className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-40"
              >
                <SkipForward size={20} />
              </button>
            </div>

            {/* Progress bar */}
            <div className="w-full flex items-center gap-2 text-[11px] font-mono tabular-nums text-text-secondary">
              <span>{fmtTime(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={Math.max(duration, 0)}
                step="any"
                value={duration > 0 ? Math.min(currentTime, duration) : 0}
                onChange={(event) => seek(Number(event.currentTarget.value))}
                disabled={!hasSong || duration <= 0}
                className="player-slider flex-1"
                aria-label="Seek"
                style={{ background: `linear-gradient(to right, var(--accent-magenta) 0 ${progressPercent}%, var(--border-subtle) ${progressPercent}% 100%)` }}
              />
              <span>{fmtTime(duration)}</span>
            </div>
          </div>

          {/* --- Right: Volume + Expand --- */}
          <div className="flex items-center gap-2 w-48 justify-end">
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
              className="player-slider w-20"
              aria-label="Volume"
              style={{ background: `linear-gradient(to right, var(--accent-magenta) 0 ${volumePercent}%, var(--border-subtle) ${volumePercent}% 100%)` }}
            />
            {/* Expand to Now Playing */}
            <button
              type="button"
              aria-label="Buka Now Playing"
              onClick={() => setNowPlayingOpen(true)}
              disabled={!hasSong}
              className="ml-1 p-1.5 rounded-lg text-text-secondary hover:text-text-primary
                         hover:bg-bg-elevated transition-colors cursor-pointer disabled:opacity-40"
            >
              <Maximize2 size={16} />
            </button>
          </div>
        </GlassSurface>
      </div>

      {/* ===== Mobile mini-player (<1024px) ===== */}
      <div className="lg:hidden fixed bottom-16 left-0 right-0 z-30 h-14">
        <LiquidDistortionLayer id="player-mobile" {...liquidProps} />

        <GlassSurface className="relative z-10 h-full flex items-center px-3 gap-3">
          {/* Tappable area to open Now Playing */}
          <button
            type="button"
            onClick={() => hasSong && setNowPlayingOpen(true)}
            className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
            aria-label="Buka Now Playing"
            disabled={!hasSong}
          >
            {/* Cover art */}
            {coverImage ? (
              <img
                src={coverImage}
                alt={title}
                className="w-10 h-10 rounded-md object-cover flex-shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-md bg-bg-elevated border border-border-subtle flex-shrink-0" />
            )}

            {/* Track info */}
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-medium truncate text-text-primary">
                {title}
              </p>
              <p className="text-[11px] truncate text-text-secondary">{artist}</p>
            </div>

            {/* Expand hint */}
            {hasSong && (
              <ChevronUp size={16} className="text-text-secondary/50 flex-shrink-0" />
            )}
          </button>

          {/* Play/Pause — separate so it doesn't open Now Playing */}
          <button
            type="button"
            aria-label={isPlaying ? "Pause" : "Play"}
            onClick={(e) => { e.stopPropagation(); togglePlay(); }}
            disabled={!hasSong}
            className="w-8 h-8 rounded-full bg-text-primary text-bg-base
                       flex items-center justify-center flex-shrink-0
                       hover:scale-105 transition-transform cursor-pointer disabled:opacity-40"
          >
            <PlayPauseIcon size={16} fill="currentColor" />
          </button>
        </GlassSurface>

        {/* Mini progress indicator */}
        {hasSong && (
          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-border-subtle">
            <div
              className="h-full bg-accent-magenta transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </div>
    </>
  );
}
