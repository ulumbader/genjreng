"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Disc3, Plus, RefreshCw, Search } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import AlbumFormModal from "@/components/studio/AlbumFormModal";
import MyAlbumsTable from "@/components/studio/MyAlbumsTable";
import { api, apiPaginated, ApiError } from "@/lib/api";
import { useRequireArtist } from "@/lib/useRequireArtist";
import type { Genre } from "@/types/admin";
import type { PaginationMeta } from "@/types/api";
import type { StudioAlbum } from "@/types/studio";

export default function StudioAlbumsPage() {
  const { isArtist } = useRequireArtist();
  const [albums, setAlbums] = useState<StudioAlbum[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [draftSearch, setDraftSearch] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    if (!isArtist) return;
    setLoading(true);
    setError("");
    setMeta(null);
    const params = new URLSearchParams({ page: String(page), per_page: "15" });
    if (search) params.set("search", search);
    try {
      const [albumResponse, genreResponse] = await Promise.all([
        apiPaginated<StudioAlbum[]>(`/studio/albums?${params.toString()}`),
        api<Genre[]>("/genres", { noAuth: true }),
      ]);
      setAlbums(albumResponse.data);
      setMeta(albumResponse.meta);
      setGenres(genreResponse);
    } catch (reason) {
      setAlbums([]);
      setError(reason instanceof ApiError ? reason.message : "Album Anda gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [isArtist, page, search]);

  useEffect(() => {
    if (!isArtist) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [isArtist, load]);

  if (!isArtist) return <p className="py-20 text-center text-sm text-text-secondary">Memeriksa akses…</p>;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Artist Studio</p><h1 className="flex items-center gap-3 font-display text-3xl font-bold"><Disc3 className="text-accent-purple" /> Album Saya</h1><p className="mt-2 text-sm text-text-secondary">Buat dan kelola album milik profil Artist Anda.</p></div>
        <button type="button" onClick={() => setCreateOpen(true)} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110"><Plus size={17} /> Buat Album</button>
      </header>

      <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(draftSearch.trim()); }} className="relative max-w-lg">
        <label htmlFor="album-search" className="sr-only">Cari album</label><Search size={16} className="pointer-events-none absolute left-3 top-3 text-text-secondary" /><input id="album-search" value={draftSearch} onChange={(event) => setDraftSearch(event.target.value)} placeholder="Cari judul album" className="w-full rounded-xl border border-border-subtle bg-bg-elevated py-2.5 pl-9 pr-24 outline-none focus:border-accent-magenta" /><button className="absolute right-1.5 top-1.5 rounded-lg bg-bg-base px-3 py-1.5 text-sm font-medium">Cari</button>
      </form>

      {success && <p role="status" className="rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400">{success}</p>}

      <GlassSurface className="overflow-hidden rounded-2xl">
        {loading ? <div className="space-y-3 p-5 animate-pulse">{Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-12 rounded-xl bg-bg-elevated" />)}</div>
          : error ? <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center"><p className="text-sm text-accent-magenta">{error}</p><button type="button" onClick={() => void load()} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white"><RefreshCw size={15} /> Coba Lagi</button></div>
          : albums.length === 0 ? <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8 text-center"><Disc3 size={38} className="text-text-secondary" /><h2 className="font-display text-xl font-semibold">Belum ada album</h2><p className="text-sm text-text-secondary">Buat album pertama Anda untuk mulai menyusun katalog.</p></div>
          : <MyAlbumsTable albums={albums} />}
        {meta && meta.last_page > 1 && <div className="flex items-center justify-between border-t border-border-subtle px-4 py-3 text-sm"><span className="text-text-secondary">{meta.total} album · halaman {meta.current_page} dari {meta.last_page}</span><div className="flex gap-2"><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading} className="rounded-lg border border-border-subtle p-2 disabled:opacity-40" aria-label="Halaman sebelumnya"><ChevronLeft size={16} /></button><button type="button" onClick={() => setPage((value) => Math.min(meta.last_page, value + 1))} disabled={page >= meta.last_page || loading} className="rounded-lg border border-border-subtle p-2 disabled:opacity-40" aria-label="Halaman berikutnya"><ChevronRight size={16} /></button></div></div>}
      </GlassSurface>

      {createOpen && <AlbumFormModal genres={genres} onClose={() => setCreateOpen(false)} onSaved={async (album) => { setCreateOpen(false); setSuccess(`${album.title} berhasil dibuat.`); if (page === 1) await load(); else setPage(1); }} />}
    </div>
  );
}
