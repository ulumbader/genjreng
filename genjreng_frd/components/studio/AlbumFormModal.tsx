"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import Modal from "@/components/Modal";
import { api, ApiError } from "@/lib/api";
import { mediaUrl } from "@/lib/mediaUrl";
import type { Genre } from "@/types/admin";
import type { StudioAlbum } from "@/types/studio";

interface AlbumFormModalProps {
  album?: StudioAlbum;
  genres: Genre[];
  onSaved: (album: StudioAlbum) => void | Promise<void>;
  onClose: () => void;
}

export default function AlbumFormModal({ album, genres, onSaved, onClose }: AlbumFormModalProps) {
  const [title, setTitle] = useState(album?.title ?? "");
  const [genreId, setGenreId] = useState(album?.genre ? String(album.genre.id) : "");
  const [releaseDate, setReleaseDate] = useState(album?.release_date ?? "");
  const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setGeneralError("");
    setFieldErrors({});

    const formData = new FormData();
    formData.set("title", title.trim());
    if (album || genreId) formData.set("genre_id", genreId);
    if (album || releaseDate) formData.set("release_date", releaseDate);
    if (cover) formData.set("cover_image", cover);
    if (album) formData.set("_method", "PATCH");

    try {
      const saved = await api<StudioAlbum>(
        album ? `/studio/albums/${album.id}` : "/studio/albums",
        { method: "POST", formData },
      );
      await onSaved(saved);
    } catch (reason) {
      if (reason instanceof ApiError) {
        setFieldErrors(reason.errors);
        setGeneralError(reason.message);
      } else {
        setGeneralError("Album gagal disimpan.");
      }
      setBusy(false);
    }
  }

  return (
    <Modal title={album ? `Edit ${album.title}` : "Buat Album Baru"} onClose={busy ? () => undefined : onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="studio-album-title" className="mb-1.5 block text-sm font-medium">Judul Album</label>
          <input id="studio-album-title" value={title} onChange={(event) => setTitle(event.target.value)} required className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta" />
          {fieldErrors.title?.map((message) => <p key={message} className="mt-1 text-xs text-accent-magenta">{message}</p>)}
        </div>
        <div>
          <label htmlFor="studio-album-genre" className="mb-1.5 block text-sm font-medium">Genre</label>
          <select id="studio-album-genre" value={genreId} onChange={(event) => setGenreId(event.target.value)} className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta">
            <option value="">Tanpa genre</option>
            {genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}
          </select>
          {fieldErrors.genre_id?.map((message) => <p key={message} className="mt-1 text-xs text-accent-magenta">{message}</p>)}
        </div>
        <div>
          <label htmlFor="studio-album-release" className="mb-1.5 block text-sm font-medium">Tanggal Rilis</label>
          <input id="studio-album-release" type="date" value={releaseDate} onChange={(event) => setReleaseDate(event.target.value)} className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta" />
          {fieldErrors.release_date?.map((message) => <p key={message} className="mt-1 text-xs text-accent-magenta">{message}</p>)}
        </div>
        <div>
          <label htmlFor="studio-album-cover" className="mb-1.5 block text-sm font-medium">Cover Album</label>
          {album?.cover_image && <img src={mediaUrl(album.cover_image)} alt={`Cover ${album.title}`} className="mb-3 size-24 rounded-xl object-cover" />}
          <input id="studio-album-cover" type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(event) => setCover(event.target.files?.[0] ?? null)} className="w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-bg-elevated file:px-3 file:py-2 file:text-text-primary" />
          <p className="mt-1 text-xs text-text-secondary">JPEG, PNG, GIF, atau WebP. Kosongkan jika tidak diubah.</p>
          {fieldErrors.cover_image?.map((message) => <p key={message} className="mt-1 text-xs text-accent-magenta">{message}</p>)}
        </div>
        {generalError && <p role="alert" className="text-sm text-accent-magenta">{generalError}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-xl px-4 py-2 text-sm text-text-secondary hover:bg-bg-elevated disabled:opacity-50">Batal</button>
          <button type="submit" disabled={busy} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy && <Loader2 size={15} className="animate-spin" />} Simpan</button>
        </div>
      </form>
    </Modal>
  );
}
