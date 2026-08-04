"use client";

import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import Link from "next/link";
import GlassSurface from "@/components/GlassSurface";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useRequireAdmin } from "@/lib/useRequireAdmin";
import { api, ApiError } from "@/lib/api";
import type { Album, Artist, Genre } from "@/types/admin";

const STORAGE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1").replace("/api/v1", "/storage");

function FieldError({ errors, field }: { errors: Record<string, string[]>; field: string }) {
  if (!errors[field]) return null;
  return <p className="mt-1 text-sm text-red-400">{errors[field][0]}</p>;
}

const inputClass =
  "w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-text-primary outline-none focus:border-accent-magenta/50 transition-colors";

const selectClass =
  "w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-text-primary outline-none focus:border-accent-magenta/50 transition-colors";

export default function AdminAlbumsPage() {
  const { isAdmin } = useRequireAdmin();

  const [albums, setAlbums] = useState<Album[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add form
  const [showAdd, setShowAdd] = useState(false);
  const [addTitle, setAddTitle] = useState("");
  const [addArtistId, setAddArtistId] = useState("");
  const [addGenreId, setAddGenreId] = useState("");
  const [addReleaseDate, setAddReleaseDate] = useState("");
  const [addCoverImage, setAddCoverImage] = useState<File | null>(null);
  const [addLoading, setAddLoading] = useState(false);
  const [addErrors, setAddErrors] = useState<Record<string, string[]>>({});
  const [addMsg, setAddMsg] = useState("");

  // Edit modal
  const [editAlbum, setEditAlbum] = useState<Album | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editArtistId, setEditArtistId] = useState("");
  const [editGenreId, setEditGenreId] = useState("");
  const [editReleaseDate, setEditReleaseDate] = useState("");
  const [editCoverImage, setEditCoverImage] = useState<File | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editErrors, setEditErrors] = useState<Record<string, string[]>>({});

  const [deleteLoading, setDeleteLoading] = useState<number | null>(null);
  const [deleteAlbum, setDeleteAlbum] = useState<Album | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [albumsData, artistsData, genresData] = await Promise.all([
        api<Album[]>("/albums?sort=created_at", { noAuth: true }),
        api<Artist[]>("/artists", { noAuth: true }),
        api<Genre[]>("/genres", { noAuth: true }),
      ]);
      setAlbums(albumsData);
      setArtists(artistsData);
      setGenres(genresData);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const timer = window.setTimeout(() => void fetchData(), 0);
    return () => window.clearTimeout(timer);
  }, [isAdmin, fetchData]);

  const resetAdd = () => {
    setAddTitle(""); setAddArtistId(""); setAddGenreId(""); setAddReleaseDate(""); setAddCoverImage(null);
    setAddErrors({}); setAddMsg(""); setShowAdd(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddErrors({}); setAddMsg("");
    const ce: Record<string, string[]> = {};
    if (!addTitle.trim()) ce.title = ["Judul album wajib diisi."];
    if (!addArtistId) ce.artist_id = ["Artist wajib dipilih."];
    if (Object.keys(ce).length > 0) { setAddErrors(ce); return; }

    const fd = new FormData();
    fd.append("title", addTitle.trim());
    fd.append("artist_id", addArtistId);
    fd.append("genre_id", addGenreId);
    fd.append("release_date", addReleaseDate);
    if (addCoverImage) fd.append("cover_image", addCoverImage);

    setAddLoading(true);
    try {
      await api<Album>("/albums", { method: "POST", formData: fd });
      resetAdd();
      setAddMsg("Album berhasil ditambahkan.");
      fetchData();
    } catch (e) {
      if (e instanceof ApiError) {
        if (Object.keys(e.errors).length > 0) setAddErrors(e.errors);
        else setAddMsg(e.message);
      } else { setAddMsg("Terjadi kesalahan."); }
    } finally { setAddLoading(false); }
  };

  const openEdit = (a: Album) => {
    setEditAlbum(a);
    setEditTitle(a.title);
    setEditArtistId(String(a.artist.id));
    setEditGenreId(a.genre ? String(a.genre.id) : "");
    setEditReleaseDate(a.release_date ?? "");
    setEditCoverImage(null);
    setEditErrors({});
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAlbum) return;
    setEditErrors({});
    const ce: Record<string, string[]> = {};
    if (!editTitle.trim()) ce.title = ["Judul album wajib diisi."];
    if (!editArtistId) ce.artist_id = ["Artist wajib dipilih."];
    if (Object.keys(ce).length > 0) { setEditErrors(ce); return; }

    const fd = new FormData();
    fd.append("title", editTitle.trim());
    fd.append("artist_id", editArtistId);
    fd.append("genre_id", editGenreId);
    fd.append("release_date", editReleaseDate);
    if (editCoverImage) fd.append("cover_image", editCoverImage);
    fd.append("_method", "PUT");

    setEditLoading(true);
    try {
      await api<Album>(`/albums/${editAlbum.id}`, { method: "POST", formData: fd });
      setEditAlbum(null);
      fetchData();
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.errors).length > 0) setEditErrors(e.errors);
    } finally { setEditLoading(false); }
  };

  const handleDelete = async () => {
    if (!deleteAlbum) return;
    setDeleteLoading(deleteAlbum.id);
    setDeleteError("");
    try {
      await api(`/albums/${deleteAlbum.id}`, { method: "DELETE" });
      setDeleteAlbum(null);
      setAlbums(prev => prev.filter(s => s.id !== deleteAlbum.id));
    } catch (e) {
      setDeleteError(e instanceof ApiError ? e.message : "Gagal menghapus album.");
    } finally { setDeleteLoading(null); }
  };

  if (!isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-text-secondary">Memeriksa akses…</p>
      </div>
    );
  }

  const albumForm = (
    prefix: "add" | "edit",
    title: string, setTitle: (v: string) => void,
    artistId: string, setArtistId: (v: string) => void,
    genreId: string, setGenreId: (v: string) => void,
    releaseDate: string, setReleaseDate: (v: string) => void,
    setCoverImage: (f: File | null) => void,
    errors: Record<string, string[]>,
  ) => (
    <>
      <div>
        <label className="block text-sm text-text-secondary mb-1">Judul *</label>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="Judul album" />
        <FieldError errors={errors} field="title" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-text-secondary mb-1">Artist *</label>
          <select value={artistId} onChange={(e) => setArtistId(e.target.value)} className={selectClass}>
            <option value="">— Pilih Artist —</option>
            {artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <FieldError errors={errors} field="artist_id" />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1">Genre</label>
          <select value={genreId} onChange={(e) => setGenreId(e.target.value)} className={selectClass}>
            <option value="">Tanpa genre</option>
            {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <FieldError errors={errors} field="genre_id" />
        </div>
      </div>
      <div>
        <label className="block text-sm text-text-secondary mb-1">Tanggal Rilis</label>
        <input type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} className={inputClass} />
        <FieldError errors={errors} field="release_date" />
      </div>
      <div>
        <label className="block text-sm text-text-secondary mb-1">
          Cover Image {prefix === "edit" ? "(kosongkan jika tidak diubah)" : ""}
        </label>
        <input type="file" accept="image/*" onChange={(e) => setCoverImage(e.target.files?.[0] ?? null)}
          className="w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-bg-elevated file:px-3 file:py-1.5 file:text-text-primary file:cursor-pointer" />
        <FieldError errors={errors} field="cover_image" />
      </div>
    </>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="font-display text-2xl font-bold">Kelola Album</h1>
        </div>
        <button onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 rounded-lg bg-accent-magenta px-4 py-2 font-semibold text-white transition-opacity hover:opacity-90">
          <Plus size={16} /> Tambah
        </button>
      </div>

      {/* Add form */}
      {showAdd && (
        <GlassSurface className="rounded-xl p-5 mb-6">
          <h2 className="font-display text-lg font-semibold mb-3">Tambah Album</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            {albumForm("add", addTitle, setAddTitle, addArtistId, setAddArtistId, addGenreId, setAddGenreId, addReleaseDate, setAddReleaseDate, setAddCoverImage, addErrors)}
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={addLoading}
                className="flex items-center gap-2 rounded-lg bg-accent-magenta px-4 py-2 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50">
                {addLoading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Tambah
              </button>
              <button type="button" onClick={resetAdd}
                className="rounded-lg px-4 py-2 text-text-secondary hover:text-text-primary transition-colors">Batal</button>
            </div>
            {addMsg && !Object.keys(addErrors).length && <p className="text-sm text-green-400">{addMsg}</p>}
          </form>
        </GlassSurface>
      )}

      {/* Table */}
      <GlassSurface className="rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={24} className="animate-spin text-text-secondary" />
          </div>
        ) : error ? (
          <div className="p-5 text-center text-red-400">{error}</div>
        ) : albums.length === 0 ? (
          <div className="p-5 text-center text-text-secondary">Belum ada album.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border-subtle text-text-secondary text-sm">
                  <th className="px-5 py-3 font-medium">ID</th>
                  <th className="px-5 py-3 font-medium">Cover</th>
                  <th className="px-5 py-3 font-medium">Judul</th>
                  <th className="px-5 py-3 font-medium">Artist</th>
                  <th className="px-5 py-3 font-medium">Genre</th>
                  <th className="px-5 py-3 font-medium">Rilis</th>
                  <th className="px-5 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {albums.map((album) => (
                  <tr key={album.id} className="border-b border-border-subtle/50 last:border-0 hover:bg-bg-elevated/50 transition-colors">
                    <td className="px-5 py-3 font-mono text-sm text-text-secondary">{album.id}</td>
                    <td className="px-5 py-3">
                      {album.cover_image ? (
                        <img src={`${STORAGE_URL}/${album.cover_image}`} alt={album.title} className="h-10 w-10 rounded object-cover" />
                      ) : (
                        <div className="h-10 w-10 rounded bg-bg-elevated flex items-center justify-center text-text-secondary text-xs">—</div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-text-primary font-medium">{album.title}</td>
                    <td className="px-5 py-3 text-text-secondary text-sm">{album.artist.name}</td>
                    <td className="px-5 py-3 text-text-secondary text-sm">{album.genre?.name ?? "—"}</td>
                    <td className="px-5 py-3 font-mono text-sm text-text-secondary">{album.release_date ?? "—"}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(album)}
                          className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors" title="Edit">
                          <Pencil size={16} />
                        </button>
                        <button onClick={() => { setDeleteAlbum(album); setDeleteError(""); }} disabled={deleteLoading === album.id}
                          aria-label={`Hapus ${album.title}`}
                          className="rounded-lg p-1.5 text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-50" title="Hapus">
                          {deleteLoading === album.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassSurface>

      {/* Edit modal */}
      {editAlbum && (
        <Modal title="Edit Album" onClose={() => setEditAlbum(null)}>
          <form onSubmit={handleEdit} className="space-y-4">
            {albumForm("edit", editTitle, setEditTitle, editArtistId, setEditArtistId, editGenreId, setEditGenreId, editReleaseDate, setEditReleaseDate, setEditCoverImage, editErrors)}
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={editLoading}
                className="flex items-center gap-2 rounded-lg bg-accent-magenta px-4 py-2 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50">
                {editLoading ? <Loader2 size={16} className="animate-spin" /> : null} Simpan
              </button>
              <button type="button" onClick={() => setEditAlbum(null)}
                className="rounded-lg px-4 py-2 text-text-secondary hover:text-text-primary transition-colors">Batal</button>
            </div>
          </form>
        </Modal>
      )}

      {deleteAlbum && (
        <ConfirmDialog
          title="Hapus album"
          description={`Hapus album “${deleteAlbum.title}”? Lagu yang masih terhubung akan kehilangan relasi album.`}
          confirmLabel="Hapus Album"
          busy={deleteLoading === deleteAlbum.id}
          error={deleteError}
          onConfirm={handleDelete}
          onClose={() => { setDeleteAlbum(null); setDeleteError(""); }}
        />
      )}
    </div>
  );
}
