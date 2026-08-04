"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Music2, RefreshCw, Search } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import ConfirmDialog from "@/components/ConfirmDialog";
import MySongsTable from "@/components/studio/MySongsTable";
import SongEditModal from "@/components/studio/SongEditModal";
import { api, apiPaginated, ApiError } from "@/lib/api";
import { useRequireArtist } from "@/lib/useRequireArtist";
import type { Genre } from "@/types/admin";
import type { PaginationMeta } from "@/types/api";
import type { StudioAlbum, StudioSong } from "@/types/studio";

export default function StudioSongsPage() {
  const { isArtist } = useRequireArtist();
  const [songs, setSongs] = useState<StudioSong[]>([]);
  const [albums, setAlbums] = useState<StudioAlbum[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [draftSearch, setDraftSearch] = useState("");
  const [search, setSearch] = useState("");
  const [albumId, setAlbumId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editSong, setEditSong] = useState<StudioSong | null>(null);
  const [deleteSong, setDeleteSong] = useState<StudioSong | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const load = useCallback(async () => {
    if (!isArtist) return;
    setLoading(true);
    setError("");
    setMeta(null);
    const params = new URLSearchParams({ page: String(page), per_page: "20" });
    if (search) params.set("search", search);
    if (albumId) params.set("album_id", albumId);
    try {
      const [songResponse, albumResponse, genreResponse] = await Promise.all([
        apiPaginated<StudioSong[]>(`/studio/songs?${params.toString()}`),
        apiPaginated<StudioAlbum[]>("/studio/albums?per_page=100"),
        api<Genre[]>("/genres", { noAuth: true }),
      ]);
      setSongs(songResponse.data);
      setMeta(songResponse.meta);
      setAlbums(albumResponse.data);
      setGenres(genreResponse);
    } catch (reason) {
      setSongs([]);
      setError(reason instanceof ApiError ? reason.message : "Musik Anda gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [albumId, isArtist, page, search]);

  useEffect(() => {
    if (!isArtist) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [isArtist, load]);

  async function removeSong() {
    if (!deleteSong) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await api(`/studio/songs/${deleteSong.id}`, { method: "DELETE" });
      setSuccess(`${deleteSong.title} berhasil dihapus.`);
      setDeleteSong(null);
      if (songs.length === 1 && page > 1) setPage((value) => value - 1);
      else await load();
    } catch (reason) {
      setDeleteError(reason instanceof ApiError ? reason.message : "Lagu gagal dihapus.");
    } finally {
      setDeleteBusy(false);
    }
  }

  if (!isArtist) return <p className="py-20 text-center text-sm text-text-secondary">Memeriksa akses…</p>;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <header><p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Artist Studio</p><h1 className="flex items-center gap-3 font-display text-3xl font-bold"><Music2 className="text-accent-magenta" /> Musik Saya</h1><p className="mt-2 text-sm text-text-secondary">Edit metadata atau hapus musik milik profil Artist Anda.</p></header>

      <div className="grid gap-3 sm:grid-cols-[minmax(15rem,1fr)_16rem]">
        <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(draftSearch.trim()); }} className="relative"><label htmlFor="song-search" className="sr-only">Cari lagu</label><Search size={16} className="pointer-events-none absolute left-3 top-3 text-text-secondary" /><input id="song-search" value={draftSearch} onChange={(event) => setDraftSearch(event.target.value)} placeholder="Cari judul lagu" className="w-full rounded-xl border border-border-subtle bg-bg-elevated py-2.5 pl-9 pr-24 outline-none focus:border-accent-magenta" /><button className="absolute right-1.5 top-1.5 rounded-lg bg-bg-base px-3 py-1.5 text-sm font-medium">Cari</button></form>
        <label><span className="sr-only">Filter album</span><select value={albumId} onChange={(event) => { setAlbumId(event.target.value); setPage(1); }} className="w-full rounded-xl border border-border-subtle bg-bg-elevated px-3 py-2.5 text-sm outline-none focus:border-accent-magenta"><option value="">Semua album</option>{albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}</select></label>
      </div>

      {success && <p role="status" className="rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400">{success}</p>}

      <GlassSurface className="overflow-hidden rounded-2xl">
        {loading ? <div className="space-y-3 p-5 animate-pulse">{Array.from({ length: 8 }).map((_, index) => <div key={index} className="h-12 rounded-xl bg-bg-elevated" />)}</div>
          : error ? <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center"><p className="text-sm text-accent-magenta">{error}</p><button type="button" onClick={() => void load()} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white"><RefreshCw size={15} /> Coba Lagi</button></div>
          : songs.length === 0 ? <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8 text-center"><Music2 size={38} className="text-text-secondary" /><h2 className="font-display text-xl font-semibold">Belum ada musik</h2><p className="text-sm text-text-secondary">Upload musik pertama Anda dari menu Upload Musik.</p></div>
          : <MySongsTable songs={songs} onEdit={setEditSong} onDelete={(song) => { setDeleteSong(song); setDeleteError(""); }} />}
        {meta && meta.last_page > 1 && <div className="flex items-center justify-between border-t border-border-subtle px-4 py-3 text-sm"><span className="text-text-secondary">{meta.total} lagu · halaman {meta.current_page} dari {meta.last_page}</span><div className="flex gap-2"><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading} className="rounded-lg border border-border-subtle p-2 disabled:opacity-40" aria-label="Halaman sebelumnya"><ChevronLeft size={16} /></button><button type="button" onClick={() => setPage((value) => Math.min(meta.last_page, value + 1))} disabled={page >= meta.last_page || loading} className="rounded-lg border border-border-subtle p-2 disabled:opacity-40" aria-label="Halaman berikutnya"><ChevronRight size={16} /></button></div></div>}
      </GlassSurface>

      {editSong && <SongEditModal song={editSong} albums={albums} genres={genres} onClose={() => setEditSong(null)} onSaved={async (saved) => { setEditSong(null); setSuccess(`${saved.title} berhasil diperbarui.`); await load(); }} />}
      {deleteSong && <ConfirmDialog title="Hapus lagu" description={`Hapus lagu “${deleteSong.title}”? File audio milik lagu ini juga akan dihapus.`} confirmLabel="Hapus Lagu" busy={deleteBusy} error={deleteError} onConfirm={removeSong} onClose={() => { setDeleteSong(null); setDeleteError(""); }} />}
    </div>
  );
}
