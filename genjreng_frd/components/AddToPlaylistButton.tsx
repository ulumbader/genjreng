"use client";

import { useEffect, useState } from "react";
import { ListPlus } from "lucide-react";
import Modal from "@/components/Modal";
import { api, ApiError } from "@/lib/api";
import { useRequireAuth } from "@/lib/useRequireAuth";
import type { PlaylistSummary } from "@/types/playlist";

function PlaylistPicker({ songId, onClose }: { songId: number; onClose: () => void }) {
  const { isAuthenticated } = useRequireAuth();
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthenticated) return;
    api<PlaylistSummary[]>("/playlists")
      .then(setPlaylists)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Playlist gagal dimuat."))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  async function add(playlistId: number) {
    setBusyId(playlistId);
    setError("");
    try {
      await api(`/playlists/${playlistId}/songs`, {
        method: "POST",
        body: { song_id: songId },
      });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Lagu gagal ditambahkan.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Modal title="Tambah ke Playlist" onClose={onClose}>
      {loading ? (
        <div className="flex flex-col gap-2 animate-pulse">
          {[1, 2, 3].map((item) => <div key={item} className="h-12 rounded-xl bg-bg-elevated" />)}
        </div>
      ) : playlists.length ? (
        <div className="flex flex-col gap-2">
          {playlists.map((playlist) => (
            <button
              key={playlist.id}
              type="button"
              disabled={busyId !== null}
              onClick={() => add(playlist.id)}
              className="flex items-center justify-between rounded-xl border border-border-subtle px-3 py-3 text-left text-sm hover:bg-bg-elevated disabled:opacity-50"
            >
              <span className="truncate font-medium">{playlist.name}</span>
              <span className="text-xs text-text-secondary">{playlist.songs_count ?? 0} lagu</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="py-4 text-center text-sm text-text-secondary">Belum ada playlist.</p>
      )}
      {error && <p className="mt-3 text-sm text-accent-magenta">{error}</p>}
    </Modal>
  );
}

export default function AddToPlaylistButton({ songId }: { songId: number }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Tambah ke playlist"
        title="Tambah ke playlist"
        className="p-1 text-text-secondary transition-colors hover:text-accent-magenta"
      >
        <ListPlus size={14} />
      </button>
      {open && <PlaylistPicker songId={songId} onClose={() => setOpen(false)} />}
    </>
  );
}
