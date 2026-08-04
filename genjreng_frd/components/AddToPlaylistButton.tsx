"use client";

import { useEffect, useState } from "react";
import { ListPlus } from "lucide-react";
import Modal from "@/components/Modal";
import { api, ApiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { PlaylistSummary } from "@/types/playlist";

interface PickerRequest {
  token: string;
  playlists: PlaylistSummary[];
  error: string;
}

function PlaylistPicker({
  songId,
  token,
  onClose,
}: {
  songId: number;
  token: string;
  onClose: () => void;
}) {
  const [request, setRequest] = useState<PickerRequest | null>(null);
  const [busy, setBusy] = useState<{ token: string; playlistId: number } | null>(null);
  const currentRequest = request?.token === token ? request : null;
  const currentBusyId = busy?.token === token ? busy.playlistId : null;

  useEffect(() => {
    const controller = new AbortController();

    api<PlaylistSummary[]>("/playlists", {
      authToken: token,
      signal: controller.signal,
    })
      .then((playlists) => {
        if (!controller.signal.aborted && useAuthStore.getState().token === token) {
          setRequest({ token, playlists, error: "" });
        }
      })
      .catch((error) => {
        if (controller.signal.aborted || useAuthStore.getState().token !== token) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          useAuthStore.getState().clearSession();
          return;
        }
        setRequest({
          token,
          playlists: [],
          error: error instanceof ApiError ? error.message : "Playlist gagal dimuat.",
        });
      });

    return () => controller.abort();
  }, [token]);

  async function add(playlistId: number) {
    setBusy({ token, playlistId });
    if (currentRequest?.error) setRequest({ ...currentRequest, error: "" });

    try {
      await api(`/playlists/${playlistId}/songs`, {
        method: "POST",
        body: { song_id: songId },
        authToken: token,
      });
      if (useAuthStore.getState().token === token) onClose();
    } catch (error) {
      if (useAuthStore.getState().token !== token) return;
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        useAuthStore.getState().clearSession();
        return;
      }
      setRequest({
        token,
        playlists: currentRequest?.playlists ?? [],
        error: error instanceof ApiError ? error.message : "Lagu gagal ditambahkan.",
      });
    } finally {
      setBusy((current) => current?.token === token ? null : current);
    }
  }

  return (
    <Modal title="Tambah ke Playlist" onClose={onClose}>
      {!currentRequest ? (
        <div className="flex flex-col gap-2 animate-pulse motion-reduce:animate-none" aria-busy="true">
          {[1, 2, 3].map((item) => <div key={item} className="h-12 rounded-xl bg-bg-elevated" />)}
        </div>
      ) : currentRequest.playlists.length ? (
        <div className="flex flex-col gap-2">
          {currentRequest.playlists.map((playlist) => (
            <button
              key={playlist.id}
              type="button"
              disabled={currentBusyId !== null}
              onClick={() => add(playlist.id)}
              className="flex items-center justify-between rounded-xl border border-border-subtle px-3 py-3 text-left text-sm hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta disabled:opacity-50"
            >
              <span className="truncate font-medium">{playlist.name}</span>
              <span className="text-xs text-text-secondary">{playlist.songs_count ?? 0} lagu</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="py-4 text-center text-sm text-text-secondary">Belum ada playlist.</p>
      )}
      {currentRequest?.error && (
        <p role="status" className="mt-3 text-sm text-accent-magenta">
          {currentRequest.error}
        </p>
      )}
    </Modal>
  );
}

export default function AddToPlaylistButton({
  songId,
  songTitle,
}: {
  songId: number;
  songTitle?: string;
}) {
  const token = useAuthStore((state) => state.token);
  const [openForToken, setOpenForToken] = useState<string | null>(null);

  if (!token) return null;
  const open = openForToken === token;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpenForToken(token)}
        aria-label={`Tambah${songTitle ? ` ${songTitle}` : " lagu"} ke playlist`}
        title="Tambah ke playlist"
        className="p-1 text-text-secondary transition-colors hover:text-accent-magenta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta"
      >
        <ListPlus size={14} />
      </button>
      {open && (
        <PlaylistPicker
          songId={songId}
          token={token}
          onClose={() => setOpenForToken(null)}
        />
      )}
    </>
  );
}
