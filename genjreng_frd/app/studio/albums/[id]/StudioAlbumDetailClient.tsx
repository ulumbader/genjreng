"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock3, Disc3, ExternalLink, Pencil, Play, RefreshCw, Trash2 } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import ConfirmDialog from "@/components/ConfirmDialog";
import AlbumFormModal from "@/components/studio/AlbumFormModal";
import { api, ApiError } from "@/lib/api";
import { mediaUrl } from "@/lib/mediaUrl";
import { useRequireArtist } from "@/lib/useRequireArtist";
import type { Genre } from "@/types/admin";
import type { StudioAlbumDetail } from "@/types/studio";

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function StudioAlbumDetailClient({ albumId }: { albumId: string }) {
  const router = useRouter();
  const { isArtist } = useRequireArtist();
  const [album, setAlbum] = useState<StudioAlbumDetail | null>(null);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const load = useCallback(async () => {
    if (!isArtist) return;
    setLoading(true);
    setError("");
    try {
      const [albumResponse, genreResponse] = await Promise.all([
        api<StudioAlbumDetail>(`/studio/albums/${encodeURIComponent(albumId)}`),
        api<Genre[]>("/genres", { noAuth: true }),
      ]);
      setAlbum(albumResponse);
      setGenres(genreResponse);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Detail album gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [albumId, isArtist]);

  useEffect(() => {
    if (!isArtist) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [isArtist, load]);

  async function deleteAlbum() {
    if (!album) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await api(`/studio/albums/${album.id}`, { method: "DELETE" });
      router.replace("/studio/albums");
    } catch (reason) {
      setDeleteError(reason instanceof ApiError ? reason.message : "Album gagal dihapus.");
      setDeleteBusy(false);
    }
  }

  if (!isArtist || loading) return <div className="mx-auto min-h-96 max-w-5xl animate-pulse rounded-2xl bg-bg-elevated" />;
  if (error || !album) return <GlassSurface className="mx-auto flex min-h-72 max-w-3xl flex-col items-center justify-center gap-4 rounded-2xl p-8 text-center"><p className="text-sm text-accent-magenta">{error || "Album tidak ditemukan."}</p><button type="button" onClick={() => void load()} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white"><RefreshCw size={15} /> Coba Lagi</button></GlassSurface>;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <Link href="/studio/albums" className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary"><ArrowLeft size={16} /> Album Saya</Link>
      {success && <p role="status" className="rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400">{success}</p>}

      <GlassSurface className="rounded-2xl p-5 md:p-7">
        <div className="flex flex-col gap-6 md:flex-row md:items-end">
          <div className="flex aspect-square w-40 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-bg-elevated shadow-xl md:w-52">
            {album.cover_image ? <img src={mediaUrl(album.cover_image)} alt={`Cover ${album.title}`} className="size-full object-cover" /> : <Disc3 size={48} className="text-text-secondary" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Album</p>
            <h1 className="mt-2 font-display text-3xl font-bold md:text-4xl">{album.title}</h1>
            <p className="mt-2 text-sm text-text-secondary">{album.genre?.name ?? "Tanpa genre"}{album.release_date ? ` · ${album.release_date}` : ""} · {album.songs_count} lagu</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={() => setEditOpen(true)} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white"><Pencil size={15} /> Edit Album</button>
              <Link href={`/album/${album.id}`} className="flex items-center gap-2 rounded-xl border border-border-subtle px-4 py-2 text-sm font-medium hover:bg-bg-elevated"><ExternalLink size={15} /> Lihat Publik</Link>
              <button type="button" onClick={() => setDeleteOpen(true)} className="flex items-center gap-2 rounded-xl bg-accent-magenta/10 px-4 py-2 text-sm font-medium text-accent-magenta"><Trash2 size={15} /> Hapus</button>
            </div>
          </div>
        </div>
      </GlassSurface>

      <GlassSurface className="overflow-hidden rounded-2xl">
        <div className="border-b border-border-subtle px-5 py-4"><h2 className="font-display text-xl font-semibold">Daftar Lagu</h2><p className="mt-1 text-xs text-text-secondary">Nomor track berikutnya yang disarankan: {album.next_track_number}</p></div>
        {album.songs.length === 0 ? <div className="p-10 text-center text-sm text-text-secondary">Album ini belum memiliki lagu.</div> : <div className="divide-y divide-border-subtle/60">{album.songs.map((song) => <div key={song.id} className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 px-5 py-3"><span className="font-mono text-xs text-text-secondary tabular-nums">{song.track_number}</span><div className="min-w-0"><p className="truncate text-sm font-medium">{song.title}</p><p className="mt-0.5 flex items-center gap-2 text-xs text-text-secondary"><Play size={11} /> {song.play_count.toLocaleString("id-ID")}</p></div><span className="flex items-center gap-1 font-mono text-xs text-text-secondary tabular-nums"><Clock3 size={12} /> {formatDuration(song.duration)}</span></div>)}</div>}
      </GlassSurface>

      {editOpen && <AlbumFormModal album={album} genres={genres} onClose={() => setEditOpen(false)} onSaved={async () => { setEditOpen(false); setSuccess("Album berhasil diperbarui."); await load(); }} />}
      {deleteOpen && <ConfirmDialog title="Hapus album" description={`Hapus album “${album.title}”? Tindakan ini tidak dapat dibatalkan.`} confirmLabel="Hapus Album" busy={deleteBusy} error={deleteError} onConfirm={deleteAlbum} onClose={() => { setDeleteOpen(false); setDeleteError(""); }} />}
    </div>
  );
}
