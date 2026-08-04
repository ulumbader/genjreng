"use client";

import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Plus, Pencil, Trash2, Check, X, Loader2 } from "lucide-react";
import Link from "next/link";
import GlassSurface from "@/components/GlassSurface";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useRequireAdmin } from "@/lib/useRequireAdmin";
import { api, ApiError } from "@/lib/api";
import type { Genre } from "@/types/admin";

export default function AdminGenresPage() {
  const { isAdmin } = useRequireAdmin();

  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add form state
  const [newName, setNewName] = useState("");
  const [addLoading, setAddLoading] = useState(false);
  const [addErrors, setAddErrors] = useState<Record<string, string[]>>({});
  const [addMsg, setAddMsg] = useState("");

  // Inline edit state
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editErrors, setEditErrors] = useState<Record<string, string[]>>({});

  // Delete state
  const [deleteLoading, setDeleteLoading] = useState<number | null>(null);
  const [deleteGenre, setDeleteGenre] = useState<Genre | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const fetchGenres = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api<Genre[]>("/genres", { noAuth: true });
      setGenres(data);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Gagal memuat genre.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const timer = window.setTimeout(() => void fetchGenres(), 0);
    return () => window.clearTimeout(timer);
  }, [isAdmin, fetchGenres]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddErrors({});
    setAddMsg("");
    if (!newName.trim()) {
      setAddErrors({ name: ["Nama genre wajib diisi."] });
      return;
    }
    setAddLoading(true);
    try {
      await api<Genre>("/genres", { method: "POST", body: { name: newName.trim() } });
      setNewName("");
      setAddMsg("Genre berhasil ditambahkan.");
      fetchGenres();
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

  const startEdit = (genre: Genre) => {
    setEditId(genre.id);
    setEditName(genre.name);
    setEditErrors({});
  };

  const cancelEdit = () => {
    setEditId(null);
    setEditName("");
    setEditErrors({});
  };

  const handleEdit = async () => {
    if (editId === null) return;
    setEditErrors({});
    if (!editName.trim()) {
      setEditErrors({ name: ["Nama genre wajib diisi."] });
      return;
    }
    setEditLoading(true);
    try {
      await api<Genre>(`/genres/${editId}`, { method: "PUT", body: { name: editName.trim() } });
      cancelEdit();
      fetchGenres();
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.errors).length > 0) {
        setEditErrors(e.errors);
      }
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteGenre) return;
    setDeleteLoading(deleteGenre.id);
    setDeleteError("");
    try {
      await api(`/genres/${deleteGenre.id}`, { method: "DELETE" });
      setDeleteGenre(null);
      await fetchGenres();
    } catch (e) {
      setDeleteError(e instanceof ApiError ? e.message : "Gagal menghapus genre.");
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
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <Link href="/admin" className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-display text-2xl font-bold">Kelola Genre</h1>
      </div>

      {/* Add form */}
      <GlassSurface className="rounded-xl p-5 mb-6">
        <h2 className="font-display text-lg font-semibold mb-3">Tambah Genre</h2>
        <form onSubmit={handleAdd} className="flex gap-3 items-start">
          <div className="flex-1">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nama genre"
              className="w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-text-primary placeholder:text-text-secondary/50 outline-none focus:border-accent-magenta/50 transition-colors"
            />
            {addErrors.name && (
              <p className="mt-1 text-sm text-red-400">{addErrors.name[0]}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={addLoading}
            className="flex items-center gap-2 rounded-lg bg-accent-magenta px-4 py-2 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {addLoading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            Tambah
          </button>
        </form>
        {addMsg && !Object.keys(addErrors).length && (
          <p className="mt-2 text-sm text-green-400">{addMsg}</p>
        )}
      </GlassSurface>

      {/* Table */}
      <GlassSurface className="rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={24} className="animate-spin text-text-secondary" />
          </div>
        ) : error ? (
          <div className="p-5 text-center text-red-400">{error}</div>
        ) : genres.length === 0 ? (
          <div className="p-5 text-center text-text-secondary">Belum ada genre.</div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border-subtle text-text-secondary text-sm">
                <th className="px-5 py-3 font-medium">ID</th>
                <th className="px-5 py-3 font-medium">Nama</th>
                <th className="px-5 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {genres.map((genre) => (
                <tr key={genre.id} className="border-b border-border-subtle/50 last:border-0 hover:bg-bg-elevated/50 transition-colors">
                  <td className="px-5 py-3 font-mono text-sm text-text-secondary">{genre.id}</td>
                  <td className="px-5 py-3">
                    {editId === genre.id ? (
                      <div>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleEdit();
                            if (e.key === "Escape") cancelEdit();
                          }}
                          className="w-full max-w-xs rounded-lg border border-border-subtle bg-bg-elevated px-3 py-1.5 text-text-primary outline-none focus:border-accent-magenta/50 transition-colors"
                          autoFocus
                        />
                        {editErrors.name && (
                          <p className="mt-1 text-sm text-red-400">{editErrors.name[0]}</p>
                        )}
                      </div>
                    ) : (
                      <span className="text-text-primary">{genre.name}</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {editId === genre.id ? (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={handleEdit}
                          disabled={editLoading}
                          className="rounded-lg p-1.5 text-green-400 hover:bg-green-400/10 transition-colors disabled:opacity-50"
                          title="Simpan"
                        >
                          {editLoading ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors"
                          title="Batal"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => startEdit(genre)}
                          className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => { setDeleteGenre(genre); setDeleteError(""); }}
                          disabled={deleteLoading === genre.id}
                          className="rounded-lg p-1.5 text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-50"
                          title="Hapus"
                          aria-label={`Hapus genre ${genre.name}`}
                        >
                          {deleteLoading === genre.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </GlassSurface>

      {deleteGenre && (
        <ConfirmDialog
          title="Hapus genre"
          description={`Hapus genre “${deleteGenre.name}”? Album dan lagu terkait akan dipertahankan tanpa genre.`}
          confirmLabel="Hapus genre"
          busy={deleteLoading === deleteGenre.id}
          error={deleteError}
          onConfirm={handleDelete}
          onClose={() => { setDeleteGenre(null); setDeleteError(""); }}
        />
      )}
    </div>
  );
}
