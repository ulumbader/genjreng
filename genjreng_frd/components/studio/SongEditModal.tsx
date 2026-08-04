"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import Modal from "@/components/Modal";
import { api, ApiError } from "@/lib/api";
import { mediaUrl } from "@/lib/mediaUrl";
import type { Genre } from "@/types/admin";
import type { StudioAlbum, StudioSong } from "@/types/studio";

interface SongEditModalProps {
  song: StudioSong;
  albums: StudioAlbum[];
  genres: Genre[];
  onSaved: (song: StudioSong) => void | Promise<void>;
  onClose: () => void;
}

export default function SongEditModal({ song, albums, genres, onSaved, onClose }: SongEditModalProps) {
  const [title, setTitle] = useState(song.title);
  const [albumId, setAlbumId] = useState(song.album ? String(song.album.id) : "");
  const [genreId, setGenreId] = useState(song.genre ? String(song.genre.id) : "");
  const [trackNumber, setTrackNumber] = useState(String(song.track_number));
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
    formData.set("_method", "PATCH");
    formData.set("title", title.trim());
    formData.set("album_id", albumId);
    formData.set("genre_id", genreId);
    formData.set("track_number", trackNumber);
    if (cover) formData.set("cover_image", cover);

    try {
      const saved = await api<StudioSong>(`/studio/songs/${song.id}`, { method: "POST", formData });
      await onSaved(saved);
    } catch (reason) {
      if (reason instanceof ApiError) {
        setFieldErrors(reason.errors);
        setGeneralError(reason.message);
      } else {
        setGeneralError("Lagu gagal diperbarui.");
      }
      setBusy(false);
    }
  }

  const fieldError = (field: string) => fieldErrors[field]?.map((message) => <p key={message} className="mt-1 text-xs text-accent-magenta">{message}</p>);

  return (
    <Modal title={`Edit ${song.title}`} onClose={busy ? () => undefined : onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div><label htmlFor="studio-song-title" className="mb-1.5 block text-sm font-medium">Judul</label><input id="studio-song-title" value={title} onChange={(event) => setTitle(event.target.value)} required className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta" />{fieldError("title")}</div>
        <div><label htmlFor="studio-song-album" className="mb-1.5 block text-sm font-medium">Album</label><select id="studio-song-album" value={albumId} onChange={(event) => setAlbumId(event.target.value)} required className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta"><option value="" disabled>Pilih album</option>{albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}</select>{fieldError("album_id")}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="studio-song-genre" className="mb-1.5 block text-sm font-medium">Genre</label><select id="studio-song-genre" value={genreId} onChange={(event) => setGenreId(event.target.value)} className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta"><option value="">Ikuti album</option>{genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}</select>{fieldError("genre_id")}</div>
          <div><label htmlFor="studio-song-track" className="mb-1.5 block text-sm font-medium">Track Number</label><input id="studio-song-track" type="number" min="1" value={trackNumber} onChange={(event) => setTrackNumber(event.target.value)} required className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 font-mono outline-none focus:border-accent-magenta" />{fieldError("track_number")}</div>
        </div>
        <div>
          <label htmlFor="studio-song-cover" className="mb-1.5 block text-sm font-medium">Cover Lagu Khusus</label>
          {song.cover_image && <img src={mediaUrl(song.cover_image)} alt={`Cover ${song.title}`} className="mb-3 size-24 rounded-xl object-cover" />}
          <input id="studio-song-cover" type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(event) => setCover(event.target.files?.[0] ?? null)} className="w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-bg-elevated file:px-3 file:py-2 file:text-text-primary" />
          <p className="mt-1 text-xs text-text-secondary">Kosongkan untuk mempertahankan cover saat ini.</p>{fieldError("cover_image")}
        </div>
        {generalError && <p role="alert" className="text-sm text-accent-magenta">{generalError}</p>}
        <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={onClose} disabled={busy} className="rounded-xl px-4 py-2 text-sm text-text-secondary hover:bg-bg-elevated disabled:opacity-50">Batal</button><button type="submit" disabled={busy} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy && <Loader2 size={15} className="animate-spin" />} Simpan</button></div>
      </form>
    </Modal>
  );
}
