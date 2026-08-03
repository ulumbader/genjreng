"use client";

import { useState, type FormEvent } from "react";
import Modal from "@/components/Modal";
import { api, ApiError } from "@/lib/api";
import type { PlaylistSummary } from "@/types/playlist";

export default function PlaylistFormModal({
  playlist,
  onClose,
  onSaved,
}: {
  playlist?: PlaylistSummary;
  onClose: () => void;
  onSaved: (playlist: PlaylistSummary) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const isPublic = data.has("is_public");
    data.set("is_public", isPublic ? "1" : "0");
    const cover = data.get("cover_image");
    if (cover instanceof File && cover.size === 0) data.delete("cover_image");

    try {
      const saved = await api<PlaylistSummary>(
        playlist ? `/playlists/${playlist.id}` : "/playlists",
        { method: playlist ? "PATCH" : "POST", formData: data },
      );
      onSaved(saved);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Playlist gagal disimpan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={playlist ? "Edit Playlist" : "Buat Playlist Baru"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          Nama
          <input
            name="name"
            required
            maxLength={255}
            defaultValue={playlist?.name}
            className="rounded-xl border border-border-subtle bg-bg-base/60 px-3 py-2.5 outline-none focus:border-accent-magenta"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Deskripsi
          <textarea
            name="description"
            rows={3}
            defaultValue={playlist?.description ?? ""}
            className="resize-none rounded-xl border border-border-subtle bg-bg-base/60 px-3 py-2.5 outline-none focus:border-accent-magenta"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Cover (opsional)
          <input
            type="file"
            name="cover_image"
            accept="image/*"
            className="text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-bg-elevated file:px-3 file:py-2 file:text-text-primary"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="is_public"
            defaultChecked={playlist?.is_public ?? false}
            className="size-4 accent-accent-magenta"
          />
          Playlist publik
        </label>
        {error && <p className="text-sm text-accent-magenta">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm text-text-secondary hover:bg-bg-elevated"
          >
            Batal
          </button>
          <button
            disabled={busy}
            className="rounded-xl bg-accent-magenta px-4 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50"
          >
            {busy ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
