"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  GripVertical,
  Music,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Trash2,
} from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import LikeButton from "@/components/LikeButton";
import LiquidDistortionLayer from "@/components/LiquidDistortionLayer";
import Modal from "@/components/Modal";
import PlaylistFormModal from "@/components/PlaylistFormModal";
import { api, ApiError } from "@/lib/api";
import { moveItem } from "@/lib/reorder";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { usePlayerStore, type PlayerSong } from "@/store/playerStore";
import type { PlaylistDetail, PlaylistSong, PlaylistSummary } from "@/types/playlist";

const STORAGE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1").replace("/api/v1", "/storage");

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, "0")}`;
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6 animate-pulse">
      <div className="flex gap-6"><div className="size-40 rounded-2xl bg-bg-elevated" /><div className="flex-1 space-y-3 pt-8"><div className="h-8 w-1/2 rounded bg-bg-elevated" /><div className="h-4 w-2/3 rounded bg-bg-elevated" /></div></div>
      {Array.from({ length: 7 }).map((_, index) => <div key={index} className="h-12 rounded-xl bg-bg-elevated" />)}
    </div>
  );
}

export default function PlaylistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated } = useRequireAuth();
  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const playSong = usePlayerStore((state) => state.playSong);
  const togglePlay = usePlayerStore((state) => state.togglePlay);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError("");
    try {
      setPlaylist(await api<PlaylistDetail>(`/playlists/${id}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Detail playlist gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    api<PlaylistDetail>(`/playlists/${id}`)
      .then(setPlaylist)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Detail playlist gagal dimuat."))
      .finally(() => setLoading(false));
  }, [id, isAuthenticated]);

  const cover = playlist?.cover_image ? `${STORAGE_URL}/${playlist.cover_image}` : undefined;
  const queue = useMemo<PlayerSong[]>(
    () => playlist?.songs.map((song) => ({ ...song, cover_image: song.cover_image ?? cover })) ?? [],
    [cover, playlist?.songs],
  );

  async function reorder(from: number, to: number) {
    if (!playlist) return;
    const previous = playlist.songs;
    const songs = moveItem(previous, from, to);
    if (songs === previous) return;
    setPlaylist({ ...playlist, songs });
    setActionError("");
    try {
      await api(`/playlists/${playlist.id}/reorder`, {
        method: "PUT",
        body: { songs: songs.map((song, index) => ({ song_id: song.id, position: index + 1 })) },
      });
    } catch (err) {
      setPlaylist((current) => current ? { ...current, songs: previous } : current);
      setActionError(err instanceof ApiError ? err.message : "Urutan lagu gagal disimpan.");
    }
  }

  async function removeSong(song: PlaylistSong) {
    if (!playlist) return;
    setActionError("");
    try {
      await api(`/playlists/${playlist.id}/songs/${song.id}`, { method: "DELETE" });
      setPlaylist({ ...playlist, songs: playlist.songs.filter((item) => item.id !== song.id) });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Lagu gagal dihapus.");
    }
  }

  function play(song: PlaylistSong) {
    if (currentSong?.id === song.id) return togglePlay();
    const selected = queue.find((item) => item.id === song.id);
    if (selected) playSong(selected, queue);
  }

  async function deletePlaylist() {
    if (!playlist) return;
    setDeleting(true);
    setActionError("");
    try {
      await api(`/playlists/${playlist.id}`, { method: "DELETE" });
      router.replace("/playlist");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Playlist gagal dihapus.");
      setConfirmDelete(false);
      setDeleting(false);
    }
  }

  if (!isAuthenticated || loading) return <DetailSkeleton />;
  if (error || !playlist) {
    return (
      <GlassSurface className="flex min-h-[50vh] flex-col items-center justify-center gap-4 rounded-2xl p-8 text-center">
        <AlertCircle size={40} className="text-accent-magenta" />
        <h1 className="font-display text-xl font-semibold">Playlist tidak dapat dimuat</h1>
        <p className="text-sm text-text-secondary">{error}</p>
        <button type="button" onClick={load} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm text-white"><RefreshCw size={15} /> Coba Lagi</button>
      </GlassSurface>
    );
  }

  return (
    <div className="flex flex-col gap-7 pb-8">
      {/* ========== Hero section (sama dengan album detail) ========== */}
      <section className="relative -mx-4 md:-mx-6 lg:-mx-8 -mt-4 md:-mt-6 overflow-hidden">
        {/* Liquid distortion backdrop (decorative only, per AGENTS.md §5.3) */}
        <div className="absolute inset-0 -z-10">
          <LiquidDistortionLayer
            id={`playlist-hero-${playlist.id}`}
            imageUrl={cover ?? undefined}
          />
        </div>
        {/* Gradient overlay for readability */}
        <div className="absolute inset-0 -z-5 bg-gradient-to-b from-bg-base/40 via-bg-base/70 to-bg-base" />

        <div className="relative px-4 md:px-6 lg:px-8 pt-12 pb-8 flex flex-col md:flex-row gap-6 items-start md:items-end">
          {/* Cover art */}
          {cover ? (
            <img
              src={cover}
              alt={playlist.name}
              className="w-48 h-48 md:w-56 md:h-56 rounded-xl object-cover shadow-2xl flex-shrink-0"
            />
          ) : (
            <div className="w-48 h-48 md:w-56 md:h-56 rounded-xl bg-bg-elevated border border-border-subtle
                            flex items-center justify-center text-text-secondary flex-shrink-0">
              <Music size={56} className="text-text-secondary" />
            </div>
          )}

          {/* Playlist info */}
          <div className="flex flex-col gap-2 min-w-0 flex-1">
            <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Playlist {playlist.is_public ? "Publik" : "Privat"}
            </span>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight leading-tight">
              {playlist.name}
            </h1>
            {playlist.description && (
              <p className="max-w-2xl text-sm text-text-secondary">{playlist.description}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text-secondary">
              <span>{playlist.songs.length} lagu</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 self-end md:self-auto">
            <button type="button" onClick={() => setEditing(true)} className="flex items-center gap-2 rounded-xl border border-border-subtle px-3 py-2 text-sm hover:bg-bg-elevated">
              <Pencil size={15} /> Edit
            </button>
            <button type="button" onClick={() => setConfirmDelete(true)} className="rounded-xl border border-border-subtle p-2 text-text-secondary hover:text-accent-magenta" aria-label="Hapus playlist">
              <Trash2 size={17} />
            </button>
          </div>
        </div>
      </section>

      {actionError && <p className="rounded-xl border border-accent-magenta/30 bg-accent-magenta/10 px-4 py-3 text-sm text-accent-magenta">{actionError}</p>}

      {playlist.songs.length ? (
        <div className="flex flex-col">
          {/* Header row (sama dengan AlbumSongList) */}
          <div className="grid grid-cols-[2rem_1fr_auto] md:grid-cols-[2rem_1fr_8rem_6rem_auto] items-center gap-3
                           px-3 py-2 text-xs font-medium text-text-secondary uppercase tracking-wider
                           border-b border-border-subtle">
            <span className="text-center">#</span>
            <span>Judul</span>
            <span className="hidden md:block text-right">Play</span>
            <span className="hidden md:block text-right font-mono">Durasi</span>
            <span className="w-28" />
          </div>

          {playlist.songs.map((song, index) => {
            const active = currentSong?.id === song.id;
            return (
              <div
                key={song.id}
                draggable
                onDragStart={() => setDraggedIndex(index)}
                onDragEnd={() => setDraggedIndex(null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => { if (draggedIndex !== null) void reorder(draggedIndex, index); setDraggedIndex(null); }}
                className={`group grid grid-cols-[2rem_1fr_auto] md:grid-cols-[2rem_1fr_8rem_6rem_auto] items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-100 ${
                  draggedIndex === index ? "opacity-40" : active ? "bg-bg-elevated" : "hover:bg-bg-elevated"
                }`}
              >
                {/* Track number / play-pause (sama dengan AlbumSongList) */}
                <button
                  type="button"
                  onClick={() => play(song)}
                  className="w-8 h-8 flex items-center justify-center rounded-full text-text-secondary hover:text-text-primary group-hover:bg-bg-elevated transition-colors cursor-pointer"
                  aria-label={`${active && isPlaying ? "Pause" : "Play"} ${song.title}`}
                >
                  {active ? (
                    isPlaying ? (
                      <Pause size={14} fill="currentColor" className="text-accent-magenta" />
                    ) : (
                      <Play size={14} fill="currentColor" className="text-accent-magenta" />
                    )
                  ) : (
                    <>
                      <span className="group-hover:hidden text-xs font-mono tabular-nums">{index + 1}</span>
                      <Play size={14} fill="currentColor" className="hidden group-hover:block" />
                    </>
                  )}
                </button>

                {/* Title */}
                <div className="min-w-0">
                  <p className={`text-sm font-medium truncate ${active ? "text-accent-magenta" : "text-text-primary"}`}>
                    {song.title}
                  </p>
                </div>

                {/* Play count (desktop) */}
                <span className="hidden md:block text-right text-xs text-text-secondary font-mono tabular-nums">
                  {song.play_count.toLocaleString()}
                </span>

                {/* Duration (desktop) */}
                <span className="hidden md:block text-right text-xs text-text-secondary font-mono tabular-nums">
                  {formatTime(song.duration)}
                </span>

                {/* Action buttons */}
                <div className="flex items-center gap-0.5 justify-end w-28">
                  <LikeButton songId={song.id} />
                  <button type="button" disabled={index === 0} onClick={() => void reorder(index, index - 1)} className="p-1 text-text-secondary hover:text-text-primary disabled:opacity-20" aria-label={`Naikkan ${song.title}`}>
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" disabled={index === playlist.songs.length - 1} onClick={() => void reorder(index, index + 1)} className="p-1 text-text-secondary hover:text-text-primary disabled:opacity-20" aria-label={`Turunkan ${song.title}`}>
                    <ArrowDown size={14} />
                  </button>
                  <button type="button" className="p-1 text-text-secondary opacity-50 cursor-grab" aria-label="Geser lagu">
                    <GripVertical size={14} />
                  </button>
                  <button type="button" onClick={() => void removeSong(song)} className="p-1 text-text-secondary hover:text-accent-magenta" aria-label={`Hapus ${song.title} dari playlist`}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <GlassSurface className="rounded-2xl p-10 text-center text-sm text-text-secondary">Belum ada lagu di playlist ini.</GlassSurface>
      )}

      {editing && (
        <PlaylistFormModal
          playlist={playlist}
          onClose={() => setEditing(false)}
          onSaved={(saved: PlaylistSummary) => {
            setPlaylist((current) => current ? { ...current, ...saved, songs: current.songs } : current);
            setEditing(false);
          }}
        />
      )}
      {confirmDelete && (
        <Modal title="Hapus Playlist?" onClose={() => setConfirmDelete(false)}>
          <p className="text-sm text-text-secondary">Playlist “{playlist.name}” akan dihapus permanen.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-xl px-4 py-2 text-sm hover:bg-bg-elevated">Batal</button>
            <button type="button" disabled={deleting} onClick={() => void deletePlaylist()} className="rounded-xl bg-accent-magenta px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{deleting ? "Menghapus..." : "Hapus"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
