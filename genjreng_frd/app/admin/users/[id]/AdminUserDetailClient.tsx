"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Disc3, Loader2, Music2, Power, PowerOff, RefreshCw, UserRound } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import ConfirmDialog from "@/components/ConfirmDialog";
import AssignArtistModal from "@/components/admin/AssignArtistModal";
import { api, ApiError } from "@/lib/api";
import { useRequireAdmin } from "@/lib/useRequireAdmin";
import type { AdminUserDetailData } from "@/types/adminUser";

type Action = "activate" | "deactivate" | null;

export default function AdminUserDetailClient({ userId }: { userId: string }) {
  const { isAdmin } = useRequireAdmin();
  const [data, setData] = useState<AdminUserDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [success, setSuccess] = useState("");
  const [action, setAction] = useState<Action>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError("");
    try {
      const response = await api<AdminUserDetailData>(`/admin/users/${encodeURIComponent(userId)}`);
      setData(response);
      setName(response.user.name);
      setEmail(response.user.email);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Detail user gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, userId]);

  useEffect(() => {
    if (!isAdmin) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [isAdmin, load]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setSuccess("");
    try {
      await api(`/admin/users/${data?.user.id}`, {
        method: "PATCH",
        body: { name: name.trim(), email: email.trim() },
      });
      setSuccess("Data user berhasil diperbarui.");
      await load();
    } catch (reason) {
      if (reason instanceof ApiError) {
        setFieldErrors(reason.errors);
        if (!Object.keys(reason.errors).length) setError(reason.message);
      } else {
        setError("Data user gagal diperbarui.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus() {
    if (!data || !action) return;
    setActionBusy(true);
    setActionError("");
    try {
      await api(`/admin/users/${data.user.id}/${action}`, { method: "POST" });
      setSuccess(`${data.user.name} berhasil ${action === "activate" ? "diaktifkan" : "dinonaktifkan"}.`);
      setAction(null);
      await load();
    } catch (reason) {
      setActionError(reason instanceof ApiError ? reason.message : "Status user gagal diubah.");
    } finally {
      setActionBusy(false);
    }
  }

  async function assignArtist(artistId: number) {
    if (!data) return;
    try {
      await api(`/admin/users/${data.user.id}/assign-artist`, {
        method: "POST",
        body: { artist_id: artistId },
      });
      setAssignOpen(false);
      setSuccess("User berhasil dihubungkan dengan profil artist.");
      await load();
    } catch (reason) {
      if (reason instanceof ApiError) throw reason;
      throw new Error("Artist gagal dihubungkan.");
    }
  }

  if (!isAdmin || loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 animate-pulse">
        <div className="h-9 w-48 rounded-xl bg-bg-elevated" />
        <div className="h-72 rounded-2xl bg-bg-elevated" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <GlassSurface className="mx-auto flex min-h-72 max-w-3xl flex-col items-center justify-center gap-4 rounded-2xl p-8 text-center">
        <p className="text-sm text-accent-magenta">{error}</p>
        <button type="button" onClick={() => void load()} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white"><RefreshCw size={15} /> Coba Lagi</button>
      </GlassSurface>
    );
  }

  if (!data) return null;
  const user = data.user;
  const initials = user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/users" aria-label="Kembali ke daftar user" className="rounded-xl p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"><ArrowLeft size={20} /></Link>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Detail User</p>
            <h1 className="font-display text-2xl font-bold">{user.name}</h1>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${user.is_active ? "bg-green-500/10 text-green-400" : "bg-accent-magenta/10 text-accent-magenta"}`}>
          {user.is_active ? "Aktif" : "Nonaktif"}
        </span>
      </header>

      {success && <p role="status" className="rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400">{success}</p>}
      {error && <p role="alert" className="rounded-xl border border-accent-magenta/20 bg-accent-magenta/10 px-4 py-3 text-sm text-accent-magenta">{error}</p>}

      <div className="grid gap-5 md:grid-cols-[1fr_18rem]">
        <GlassSurface className="rounded-2xl p-5 md:p-6">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-accent-magenta to-accent-purple font-display text-lg font-bold text-white">{initials || "?"}</div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.name}</p>
              <p className="truncate text-sm text-text-secondary">{user.email}</p>
              <p className="mt-1 text-xs text-text-secondary">{user.role === "admin" ? "Admin" : "Artist"}</p>
            </div>
          </div>
          <form onSubmit={save} className="space-y-4">
            <div>
              <label htmlFor="admin-user-name" className="mb-1.5 block text-sm font-medium">Nama</label>
              <input id="admin-user-name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={255} className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta" />
              {fieldErrors.name?.map((message) => <p key={message} className="mt-1 text-xs text-accent-magenta">{message}</p>)}
            </div>
            <div>
              <label htmlFor="admin-user-email" className="mb-1.5 block text-sm font-medium">Email</label>
              <input id="admin-user-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={255} className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta" />
              {fieldErrors.email?.map((message) => <p key={message} className="mt-1 text-xs text-accent-magenta">{message}</p>)}
            </div>
            <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {saving && <Loader2 size={15} className="animate-spin" />} Simpan Perubahan
            </button>
          </form>
        </GlassSurface>

        <div className="space-y-5">
          <GlassSurface className="rounded-2xl p-5">
            <h2 className="mb-4 font-display text-lg font-semibold">Konten Artist</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-bg-elevated p-3"><Disc3 size={18} className="mb-2 text-accent-purple" /><p className="font-mono text-xl font-semibold tabular-nums">{user.albums_count}</p><p className="text-xs text-text-secondary">Album</p></div>
              <div className="rounded-xl bg-bg-elevated p-3"><Music2 size={18} className="mb-2 text-accent-magenta" /><p className="font-mono text-xl font-semibold tabular-nums">{user.songs_count}</p><p className="text-xs text-text-secondary">Lagu</p></div>
            </div>
            <div className="mt-4 rounded-xl border border-border-subtle p-3">
              <p className="text-xs text-text-secondary">Profil Artist</p>
              <p className="mt-1 text-sm font-medium">{user.artist?.name ?? "Belum terhubung"}</p>
            </div>
            {user.role === "user" && !user.artist && (
              <button type="button" onClick={() => setAssignOpen(true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle px-3 py-2 text-sm font-medium hover:bg-bg-elevated"><UserRound size={16} /> Hubungkan Artist</button>
            )}
          </GlassSurface>

          <GlassSurface className="rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold">Akses Akun</h2>
            <p className="mt-1 text-xs leading-5 text-text-secondary">User nonaktif tidak dapat login atau memakai endpoint privat.</p>
            <button
              type="button"
              onClick={() => setAction(user.is_active ? "deactivate" : "activate")}
              className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${user.is_active ? "bg-accent-magenta/10 text-accent-magenta" : "bg-green-500/10 text-green-400"}`}
            >
              {user.is_active ? <PowerOff size={16} /> : <Power size={16} />}
              {user.is_active ? "Nonaktifkan User" : "Aktifkan User"}
            </button>
          </GlassSurface>
        </div>
      </div>

      {assignOpen && (
        <AssignArtistModal userName={user.name} artists={data.available_artists} onAssign={assignArtist} onClose={() => setAssignOpen(false)} />
      )}
      {action && (
        <ConfirmDialog
          title={action === "deactivate" ? "Nonaktifkan user" : "Aktifkan user"}
          description={action === "deactivate" ? `${user.name} tidak akan dapat login atau memakai endpoint privat.` : `${user.name} akan memperoleh kembali akses login dan endpoint privat.`}
          confirmLabel={action === "deactivate" ? "Nonaktifkan" : "Aktifkan"}
          tone={action === "deactivate" ? "danger" : "primary"}
          busy={actionBusy}
          error={actionError}
          onConfirm={changeStatus}
          onClose={() => { setAction(null); setActionError(""); }}
        />
      )}
    </div>
  );
}
