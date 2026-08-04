"use client";

import { Play, Pause } from "lucide-react";
import LikeButton from "@/components/LikeButton";
import AddToPlaylistButton from "@/components/AddToPlaylistButton";
import { usePlayerStore, type PlayerSong } from "@/store/playerStore";

interface AlbumSong {
  id: number;
  title: string;
  duration: number;
  track_number: number;
  play_count: number;
  stream_url: string;
  cover_image: string | null;
  genre: { id: number; name: string } | null;
}

interface AlbumSongListProps {
  songs: AlbumSong[];
  album: { id: number; title: string; cover_image: string | null };
  artist: { id: number; name: string };
  genre: { id: number; name: string } | null;
  storageUrl: string;
}

function fmtTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Client component: song list with play buttons.
 * Calls playerStore.playSong with the full album queue.
 */
export default function AlbumSongList({
  songs,
  album,
  artist,
  genre,
  storageUrl,
}: AlbumSongListProps) {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playSong = usePlayerStore((s) => s.playSong);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  // Build PlayerSong queue from album songs
  const queue: PlayerSong[] = songs.map((s) => ({
    ...s,
    cover_image: s.cover_image ?? undefined,
    artist,
    album: {
      id: album.id,
      title: album.title,
      cover_image: album.cover_image
        ? `${storageUrl}/${album.cover_image}`
        : undefined,
    },
    genre: s.genre ?? genre ?? undefined,
  }));

  const handlePlay = (song: AlbumSong) => {
    const playerSong = queue.find((q) => q.id === song.id);
    if (!playerSong) return;

    // If same song, toggle play/pause
    if (currentSong?.id === song.id) {
      togglePlay();
    } else {
      playSong(playerSong, queue);
    }
  };

  if (songs.length === 0) {
    return (
      <p className="text-text-secondary text-sm text-center py-8">
        Belum ada lagu di album ini.
      </p>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Header row */}
      <div className="grid grid-cols-[2rem_1fr_auto] md:grid-cols-[2rem_1fr_8rem_6rem_auto] items-center gap-3
                       px-3 py-2 text-xs font-medium text-text-secondary uppercase tracking-wider
                       border-b border-border-subtle">
        <span className="text-center">#</span>
        <span>Judul</span>
        <span className="hidden md:block text-right">Play</span>
        <span className="hidden md:block text-right font-mono">Durasi</span>
        <span className="w-16" />
      </div>

      {/* Song rows */}
      {songs.map((song) => {
        const isActive = currentSong?.id === song.id;
        const isThisPlaying = isActive && isPlaying;

        return (
          <div
            key={song.id}
            className={`group grid grid-cols-[2rem_1fr_auto] md:grid-cols-[2rem_1fr_8rem_6rem_auto]
                        items-center gap-3 px-3 py-2.5 rounded-lg
                        transition-colors duration-100
                        ${isActive ? "bg-bg-elevated" : "hover:bg-bg-elevated"}`}
          >
            {/* Track number / play button */}
            <button
              type="button"
              onClick={() => handlePlay(song)}
              className="w-8 h-8 flex items-center justify-center rounded-full
                         text-text-secondary hover:text-text-primary
                         group-hover:bg-bg-elevated transition-colors cursor-pointer"
              aria-label={isThisPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
            >
              {isActive ? (
                isThisPlaying ? (
                  <Pause size={14} fill="currentColor" className="text-accent-magenta" />
                ) : (
                  <Play size={14} fill="currentColor" className="text-accent-magenta" />
                )
              ) : (
                <>
                  <span className="group-hover:hidden text-xs font-mono tabular-nums">
                    {song.track_number}
                  </span>
                  <Play size={14} fill="currentColor" className="hidden group-hover:block" />
                </>
              )}
            </button>

            {/* Title */}
            <div className="min-w-0">
              <p className={`text-sm font-medium truncate ${isActive ? "text-accent-magenta" : "text-text-primary"}`}>
                {song.title}
              </p>
            </div>

            {/* Play count (desktop) */}
            <span className="hidden md:block text-right text-xs text-text-secondary font-mono tabular-nums">
              {song.play_count.toLocaleString()}
            </span>

            {/* Duration (desktop) */}
            <span className="hidden md:block text-right text-xs text-text-secondary font-mono tabular-nums">
              {fmtTime(song.duration)}
            </span>

            {/* Action buttons */}
            <div className="flex items-center gap-1 justify-end w-16">
              <LikeButton songId={song.id} />
              <AddToPlaylistButton songId={song.id} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
