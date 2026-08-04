"use client";

import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import Link from "next/link";
import GlassSurface from "@/components/GlassSurface";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useRequireAdmin } from "@/lib/useRequireAdmin";
import { api, ApiError } from "@/lib/api";
import type { Artist } from "@/types/admin";

const STORAGE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1").replace("/api/v1", "/storage");

function FieldError({ errors, field }: { errors: Record<string, string[]>; field: string }) {
  if (!errors[field]) return null;
  return <p className="mt-1 text-sm text-red-400">{errors[field][0]}</p>;
}

export default function AdminArtistsPage() {
  const { isAdmin } = useRequireAdmin();

  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add form
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState("");
  const [addBio, setAddBio] = useState("");
  const [addImage, setAddImage] = useState<File | null>(null);
  const [addLoading, setAddLoading] = useState(false);
  const [addErrors, setAddErrors] = useState<Record<string, string[]>>({});
  const [addMsg, setAddMsg] = useState("");

  // Edit modal
  const [editArtist, setEditArtist] = useState<Artist | null>(null);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editImage, setEditImage] = useState<File | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editErrors, setEditErrors] = useState<Record<string, string[]>>({});

  // Delete
  const [deleteLoading, setDeleteLoading] = useState<number | null>(null);
  const [deleteArtist, setDeleteArtist] = useState<Artist | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const fetchArtists = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api<Artist[]>("/artists", { noAuth: true });
      setArtists(data);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Gagal memuat artis.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const timer = window.setTimeout(() => void fetchArtists(), 0);
    return () => window.clearTimeout(timer);
  }, [isAdmin, fetchArtists]);

  const resetAdd = () => {
    setAddName("");
    setAddBio("");
    setAddImage(null);
    setAddErrors({});
    setAddMsg("");
    setShowAdd(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddErrors({});
    setAddMsg("");
    const clientErrors: Record<string, string[]> = {};
    if (!addName.trim()) clientErrors.name = ["Nama artis wajib diisi."];
    if (Object.keys(clientErrors).length > 0) { setAddErrors(clientErrors); return; }

    const fd = new FormData();
    fd.append("name", addName.trim());
    fd.append("bio", addBio.trim());
    if (addImage) fd.append("image", addImage);

    setAddLoading(true);
    try {
      await api<Artist>("/artists", { method: "POST", formData: fd });
      resetAdd();
      setAddMsg("Artis berhasil ditambahkan.");
      fetchArtists();
    } catch (e) {
      if (e instanceof ApiError) {
        if (Object.keys(e.errors).length > 0) setAddErrors(e.errors);
        else setAddMsg(e.message);
      } else {
        setAddMsg("Terjadi kesalahan.");
      }
    } finally {
      setAddLoading(false);
    }
  };

  const openEdit = (a: Artist) => {
    setEditArtist(a);
    setEditName(a.name);
    setEditBio(a.bio ?? "");
    setEditImage(null);
    setEditErrors({});
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editArtist) return;
    setEditErrors({});
    const clientErrors: Record<string, string[]> = {};
    if (!editName.trim()) clientErrors.name = ["Nama artis wajib diisi."];
    if (Object.keys(clientErrors).length > 0) { setEditErrors(clientErrors); return; }

    const fd = new FormData();
    fd.append("name", editName.trim());
    fd.append("bio", editBio.trim());
    if (editImage) fd.append("image", editImage);
    fd.append("_method", "PUT");

    setEditLoading(true);
    try {
      await api<Artist>(`/artists/${editArtist.id}`, { method: "POST", formData: fd });
      setEditArtist(null);
      fetchArtists();
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.errors).length > 0) {
        setEditErrors(e.errors);
      }
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteArtist) return;
    setDeleteLoading(deleteArtist.id);
    setDeleteError("");
    try {
      await api(`/artists/${deleteArtist.id}`, { method: "DELETE" });
      setDeleteArtist(null);
      await fetchArtists();
    } catch (e) {
      setDeleteError(e instanceof ApiError ? e.message : "Gagal menghapus artis.");
    } finally {
      setDeleteLoading(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-text-secondary">Memeriksa akses…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="font-display text-2xl font-bold">Kelola Artist</h1>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 rounded-lg bg-accent-magenta px-4 py-2 font-semibold text-white transition-opacity hover:opacity-90"
        >
          <Plus size={16} /> Tambah
        </button>
      </div>

      {/* Add form */}
      {showAdd && (
        <GlassSurface className="rounded-xl p-5 mb-6">
          <h2 className="font-display text-lg font-semibold mb-3">Tambah Artist</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-sm text-text-secondary mb-1">Nama *</label>
              <input type="text" value={addName} onChange={(e) => setAddName(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-text-primary placeholder:text-text-secondary/50 outline-none focus:border-accent-magenta/50 transition-colors"
                placeholder="Nama artis" />
              <FieldError errors={addErrors} field="name" />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">Bio</label>
              <textarea value={addBio} onChange={(e) => setAddBio(e.target.value)} rows={3}
                className="w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-text-primary placeholder:text-text-secondary/50 outline-none focus:border-accent-magenta/50 transition-colors resize-none"
                placeholder="Bio artis" />
              <FieldError errors={addErrors} field="bio" />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">Gambar</label>
              <input type="file" accept="image/*" onChange={(e) => setAddImage(e.target.files?.[0] ?? null)}
                className="w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-bg-elevated file:px-3 file:py-1.5 file:text-text-primary file:cursor-pointer" />
              <FieldError errors={addErrors} field="image" />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={addLoading}
                className="flex items-center gap-2 rounded-lg bg-accent-magenta px-4 py-2 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50">
                {addLoading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Tambah
              </button>
              <button type="button" onClick={resetAdd}
                className="rounded-lg px-4 py-2 text-text-secondary hover:text-text-primary transition-colors">
                Batal
              </button>
            </div>
            {addMsg && !Object.keys(addErrors).length && (
              <p className="text-sm text-green-400">{addMsg}</p>
            )}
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
        ) : artists.length === 0 ? (
          <div className="p-5 text-center text-text-secondary">Belum ada artis.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border-subtle text-text-secondary text-sm">
                  <th className="px-5 py-3 font-medium">ID</th>
                  <th className="px-5 py-3 font-medium">Gambar</th>
                  <th className="px-5 py-3 font-medium">Nama</th>
                  <th className="px-5 py-3 font-medium">Bio</th>
                  <th className="px-5 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {artists.map((artist) => (
                  <tr key={artist.id} className="border-b border-border-subtle/50 last:border-0 hover:bg-bg-elevated/50 transition-colors">
                    <td className="px-5 py-3 font-mono text-sm text-text-secondary">{artist.id}</td>
                    <td className="px-5 py-3">
                      {artist.image ? (
                        <img src={`${STORAGE_URL}/${artist.image}`} alt={artist.name} className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-bg-elevated flex items-center justify-center text-text-secondary text-xs">—</div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-text-primary font-medium">{artist.name}</td>
                    <td className="px-5 py-3 text-text-secondary text-sm max-w-[200px] truncate">{artist.bio || "—"}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(artist)}
                          className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors"
                          title="Edit">
                          <Pencil size={16} />
                        </button>
                        <button onClick={() => { setDeleteArtist(artist); setDeleteError(""); }} disabled={deleteLoading === artist.id}
                          className="rounded-lg p-1.5 text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-50"
                          title="Hapus"
                          aria-label={`Hapus artis ${artist.name}`}>
                          {deleteLoading === artist.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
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
      {editArtist && (
        <Modal title="Edit Artist" onClose={() => setEditArtist(null)}>
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <label className="block text-sm text-text-secondary mb-1">Nama *</label>
              <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-text-primary outline-none focus:border-accent-magenta/50 transition-colors" />
              <FieldError errors={editErrors} field="name" />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">Bio</label>
              <textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} rows={3}
                className="w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-text-primary outline-none focus:border-accent-magenta/50 transition-colors resize-none" />
              <FieldError errors={editErrors} field="bio" />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">Gambar (kosongkan jika tidak diubah)</label>
              <input type="file" accept="image/*" onChange={(e) => setEditImage(e.target.files?.[0] ?? null)}
                className="w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-bg-elevated file:px-3 file:py-1.5 file:text-text-primary file:cursor-pointer" />
              <FieldError errors={editErrors} field="image" />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={editLoading}
                className="flex items-center gap-2 rounded-lg bg-accent-magenta px-4 py-2 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50">
                {editLoading ? <Loader2 size={16} className="animate-spin" /> : null} Simpan
              </button>
              <button type="button" onClick={() => setEditArtist(null)}
                className="rounded-lg px-4 py-2 text-text-secondary hover:text-text-primary transition-colors">
                Batal
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteArtist && (
        <ConfirmDialog
          title="Hapus artis"
          description={`Hapus artis “${deleteArtist.name}”? Album dan lagu milik artis ini juga akan terhapus secara permanen.`}
          confirmLabel="Hapus artis"
          busy={deleteLoading === deleteArtist.id}
          error={deleteError}
          onConfirm={handleDelete}
          onClose={() => { setDeleteArtist(null); setDeleteError(""); }}
        />
      )}
    </div>
  );
}
