"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Filter, RefreshCw, Search, Users } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import ConfirmDialog from "@/components/ConfirmDialog";
import UserManagementTable from "@/components/admin/UserManagementTable";
import { api, apiPaginated, ApiError } from "@/lib/api";
import { useRequireAdmin } from "@/lib/useRequireAdmin";
import type { PaginationMeta } from "@/types/api";
import type { AdminUser } from "@/types/adminUser";

export default function AdminUsersPage() {
  const { isAdmin } = useRequireAdmin();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [draftSearch, setDraftSearch] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [artistFilter, setArtistFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmUser, setConfirmUser] = useState<AdminUser | null>(null);
  const [confirmError, setConfirmError] = useState("");
  const [busyUserId, setBusyUserId] = useState<number | null>(null);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError("");
    setMeta(null);
    const params = new URLSearchParams({ page: String(page), per_page: "15" });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (artistFilter) params.set("artist", artistFilter);

    try {
      const response = await apiPaginated<AdminUser[]>(`/admin/users?${params.toString()}`);
      setUsers(response.data);
      setMeta(response.meta);
    } catch (reason) {
      setUsers([]);
      setError(reason instanceof ApiError ? reason.message : "Daftar user gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [artistFilter, isAdmin, page, search, status]);

  useEffect(() => {
    if (!isAdmin) return;
    const timer = window.setTimeout(() => void loadUsers(), 0);
    return () => window.clearTimeout(timer);
  }, [isAdmin, loadUsers]);

  async function toggleActive() {
    if (!confirmUser) return;
    setBusyUserId(confirmUser.id);
    setConfirmError("");
    const action = confirmUser.is_active ? "deactivate" : "activate";
    try {
      await api(`/admin/users/${confirmUser.id}/${action}`, { method: "POST" });
      setSuccess(
        `${confirmUser.name} berhasil ${confirmUser.is_active ? "dinonaktifkan" : "diaktifkan"}.`,
      );
      setConfirmUser(null);
      await loadUsers();
    } catch (reason) {
      setConfirmError(reason instanceof ApiError ? reason.message : "Status user gagal diubah.");
    } finally {
      setBusyUserId(null);
    }
  }

  function applySearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(draftSearch.trim());
  }

  function resetFilters() {
    setDraftSearch("");
    setSearch("");
    setStatus("");
    setArtistFilter("");
    setPage(1);
  }

  if (!isAdmin) {
    return <p className="py-20 text-center text-sm text-text-secondary">Memeriksa akses…</p>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <header>
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Admin Console</p>
        <h1 className="flex items-center gap-3 font-display text-3xl font-bold">
          <Users className="text-accent-magenta" /> Kelola Users
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          Kelola akun, status login, dan hubungan user dengan profil artist.
        </p>
      </header>

      <GlassSurface className="rounded-2xl p-4">
        <form onSubmit={applySearch} className="grid gap-3 md:grid-cols-[minmax(14rem,1fr)_11rem_12rem_auto]">
          <label className="relative block">
            <span className="sr-only">Cari user</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-3 text-text-secondary" />
            <input
              value={draftSearch}
              onChange={(event) => setDraftSearch(event.target.value)}
              placeholder="Cari nama atau email"
              className="w-full rounded-xl border border-border-subtle bg-bg-base py-2.5 pl-9 pr-3 text-sm outline-none focus:border-accent-magenta"
            />
          </label>
          <label>
            <span className="sr-only">Filter status</span>
            <select
              value={status}
              onChange={(event) => { setStatus(event.target.value); setPage(1); }}
              className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 text-sm outline-none focus:border-accent-magenta"
            >
              <option value="">Semua status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Filter hubungan artist</span>
            <select
              value={artistFilter}
              onChange={(event) => { setArtistFilter(event.target.value); setPage(1); }}
              className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 text-sm outline-none focus:border-accent-magenta"
            >
              <option value="">Semua hubungan</option>
              <option value="assigned">Sudah terhubung</option>
              <option value="unassigned">Belum terhubung</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button type="submit" className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent-magenta px-4 py-2.5 text-sm font-semibold text-white">
              <Filter size={15} /> Terapkan
            </button>
            <button type="button" onClick={resetFilters} aria-label="Reset filter" className="rounded-xl border border-border-subtle px-3 text-text-secondary hover:bg-bg-elevated hover:text-text-primary">
              <RefreshCw size={16} />
            </button>
          </div>
        </form>
      </GlassSurface>

      {success && (
        <p role="status" className="rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400">
          {success}
        </p>
      )}

      <GlassSurface className="overflow-hidden rounded-2xl">
        {loading ? (
          <div className="space-y-3 p-5 animate-pulse">
            {Array.from({ length: 7 }).map((_, index) => <div key={index} className="h-12 rounded-xl bg-bg-elevated" />)}
          </div>
        ) : error ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center">
            <p className="text-sm text-accent-magenta">{error}</p>
            <button type="button" onClick={() => void loadUsers()} className="rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white">Coba Lagi</button>
          </div>
        ) : users.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8 text-center text-text-secondary">
            <Users size={36} />
            <p className="text-sm">Tidak ada user yang cocok dengan filter.</p>
          </div>
        ) : (
          <UserManagementTable users={users} busyUserId={busyUserId} onToggleActive={setConfirmUser} />
        )}

        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-between border-t border-border-subtle px-4 py-3 text-sm">
            <span className="text-text-secondary">{meta.total} user · halaman {meta.current_page} dari {meta.last_page}</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading} className="rounded-lg border border-border-subtle p-2 disabled:opacity-40" aria-label="Halaman sebelumnya"><ChevronLeft size={16} /></button>
              <button type="button" onClick={() => setPage((value) => Math.min(meta.last_page, value + 1))} disabled={page >= meta.last_page || loading} className="rounded-lg border border-border-subtle p-2 disabled:opacity-40" aria-label="Halaman berikutnya"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </GlassSurface>

      {confirmUser && (
        <ConfirmDialog
          title={confirmUser.is_active ? "Nonaktifkan user" : "Aktifkan user"}
          description={confirmUser.is_active
            ? `${confirmUser.name} tidak akan dapat login atau memakai endpoint privat sampai diaktifkan kembali.`
            : `${confirmUser.name} akan dapat login dan memakai fitur privat kembali.`}
          confirmLabel={confirmUser.is_active ? "Nonaktifkan" : "Aktifkan"}
          tone={confirmUser.is_active ? "danger" : "primary"}
          busy={busyUserId === confirmUser.id}
          error={confirmError}
          onConfirm={toggleActive}
          onClose={() => { setConfirmUser(null); setConfirmError(""); }}
        />
      )}
    </div>
  );
}
