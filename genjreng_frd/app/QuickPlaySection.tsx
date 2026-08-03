"use client";

import { Play, Pause } from "lucide-react";
import { usePlayerStore, type PlayerSong } from "@/store/playerStore";

/* ------------------------------------------------------------------ */
/*  Types — song shape returned by GET /songs                         */
/* ------------------------------------------------------------------ */

export interface QuickPlaySong {
  id: number;
  title: string;
  duration: number;
  track_number: number;
  play_count: number;
  stream_url: string;
  cover_image: string | null;
  artist: { id: number; name: string };
  album: { id: number; title: string } | null;
  genre: { id: number; name: string } | null;
}

interface QuickPlaySectionProps {
  songs: QuickPlaySong[];
  storageUrl: string;
}

function fmtTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Client component for Quick Play section on Home page.
 * Receives songs (fetched server-side) and wires up the player store.
 *
 * Design: horizontal-scroll row of square cards, each showing cover art,
 * play/pause overlay, song title, and artist name — same premium aesthetic
 * as album cards on Home.
 */
export default function QuickPlaySection({ songs, storageUrl }: QuickPlaySectionProps) {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playSong = usePlayerStore((s) => s.playSong);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  // Build player queue from the section songs
  const queue: PlayerSong[] = songs.map((song) => ({
    ...song,
    cover_image: song.cover_image ? `${storageUrl}/${song.cover_image}` : undefined,
    album: song.album
      ? { id: song.album.id, title: song.album.title, cover_image: undefined }
      : undefined,
    genre: song.genre ?? undefined,
  }));

  function handlePlay(song: QuickPlaySong) {
    const playerSong = queue.find((q) => q.id === song.id);
    if (!playerSong) return;
    if (currentSong?.id === song.id) {
      togglePlay();
    } else {
      playSong(playerSong, queue);
    }
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-hide">
      {songs.map((song) => {
        const coverUrl = song.cover_image ? `${storageUrl}/${song.cover_image}` : null;
        const isActive = currentSong?.id === song.id;
        const isThisPlaying = isActive && isPlaying;

        return (
          <button
            key={song.id}
            type="button"
            onClick={() => handlePlay(song)}
            aria-label={`${isThisPlaying ? "Pause" : "Play"} ${song.title}`}
            className="group flex-shrink-0 w-36 sm:w-40 flex flex-col gap-2 text-left"
          >
            {/* Cover art with play/pause overlay */}
            <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-bg-elevated border border-border-subtle">
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt={song.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-text-secondary text-3xl">
                  ♪
                </div>
              )}

              {/* Hover overlay with play/pause button */}
              <div
                className={`absolute inset-0 flex items-center justify-center
                            bg-bg-base/40 backdrop-blur-[2px] transition-opacity duration-200
                            ${isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg
                              transition-transform duration-150 group-hover:scale-110
                              ${isActive
                                ? "bg-accent-magenta text-white"
                                : "bg-white/90 text-bg-base"}`}
                >
                  {isThisPlaying ? (
                    <Pause size={16} fill="currentColor" />
                  ) : (
                    <Play size={16} fill="currentColor" className="translate-x-0.5" />
                  )}
                </div>
              </div>

              {/* Active playing indicator pill */}
              {isActive && (
                <div className="absolute top-2 right-2 bg-accent-magenta text-white text-[10px] font-medium px-1.5 py-0.5 rounded-full leading-none">
                  {isThisPlaying ? "▶" : "II"}
                </div>
              )}
            </div>

            {/* Song info */}
            <div className="min-w-0 px-0.5">
              <p className={`text-sm font-medium truncate ${isActive ? "text-accent-magenta" : "text-text-primary"}`}>
                {song.title}
              </p>
              <p className="text-xs truncate text-text-secondary">
                {song.artist.name}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-text-secondary mt-0.5">
                {song.play_count.toLocaleString()} putar · {fmtTime(song.duration)}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
