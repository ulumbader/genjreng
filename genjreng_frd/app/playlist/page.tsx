"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Music, Plus, RefreshCw } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import PlaylistFormModal from "@/components/PlaylistFormModal";
import { api, ApiError } from "@/lib/api";
import { useRequireAuth } from "@/lib/useRequireAuth";
import type { PlaylistSummary } from "@/types/playlist";

const STORAGE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1").replace("/api/v1", "/storage");

function PlaylistSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 animate-pulse">
      {Array.from({ length: 12 }).map((_, index) => (
        <div key={index} className="rounded-xl bg-bg-elevated" style={{ aspectRatio: "1/1.35" }} />
      ))}
    </div>
  );
}

export default function PlaylistPage() {
  const { isAuthenticated } = useRequireAuth();
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError("");
    try {
      setPlaylists(await api<PlaylistSummary[]>("/playlists"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Playlist gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    api<PlaylistSummary[]>("/playlists")
      .then(setPlaylists)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Playlist gagal dimuat."))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (!isAuthenticated || loading) return <PlaylistSkeleton />;

  return (
    <div className="flex flex-col gap-6 pb-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-text-secondary">Koleksi Saya</p>
          <h1 className="font-display text-3xl font-bold">Playlist</h1>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2.5 text-sm font-medium text-white hover:brightness-110"
        >
          <Plus size={17} /> Buat Playlist Baru
        </button>
      </header>

      {error ? (
        <GlassSurface className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl p-8 text-center">
          <AlertCircle size={36} className="text-accent-magenta" />
          <p className="text-sm text-text-secondary">{error}</p>
          <button type="button" onClick={load} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm text-white">
            <RefreshCw size={15} /> Coba Lagi
          </button>
        </GlassSurface>
      ) : playlists.length ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {playlists.map((playlist, i) => {
            const cover = playlist.cover_image ? `${STORAGE_URL}/${playlist.cover_image}` : null;
            return (
              <Link key={playlist.id} href={`/playlist/${playlist.id}`} className="group">
                {i < 2 ? (
                  /* First 2 playlists: glass-surface card (sama dengan 4 album pertama di Home) */
                  <GlassSurface className="rounded-xl p-3 flex flex-col gap-2 h-full
                                           hover:scale-[1.02] transition-transform duration-200">
                    <div className="aspect-square rounded-lg overflow-hidden bg-bg-elevated">
                      {cover ? (
                        <img
                          src={cover}
                          alt={playlist.name}
                          className="w-full h-full object-cover"
                          loading={i < 2 ? "eager" : "lazy"}
                        />
                      ) : (
                        <div className="w-full h-full bg-bg-elevated flex items-center justify-center text-text-secondary text-2xl">
                          <Music size={36} className="text-text-secondary" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate text-text-primary">
                        {playlist.name}
                      </p>
                      <p className="text-xs truncate text-text-secondary">
                        {playlist.songs_count ?? 0} lagu
                      </p>
                    </div>
                  </GlassSurface>
                ) : (
                  /* Remaining playlists: regular card (sama dengan album biasa di Home) */
                  <div className="rounded-xl bg-bg-elevated border border-border-subtle p-3
                                  flex flex-col gap-2 h-full
                                  hover:scale-[1.02] transition-transform duration-200">
                    <div className="aspect-square rounded-lg overflow-hidden bg-bg-base">
                      {cover ? (
                        <img
                          src={cover}
                          alt={playlist.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-bg-base flex items-center justify-center text-text-secondary text-2xl">
                          <Music size={36} className="text-text-secondary" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate text-text-primary">
                        {playlist.name}
                      </p>
                      <p className="text-xs truncate text-text-secondary">
                        {playlist.songs_count ?? 0} lagu
                      </p>
                    </div>
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      ) : (
        <GlassSurface className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl p-8 text-center">
          <Music size={40} className="text-text-secondary" />
          <h2 className="font-display text-xl font-semibold">Belum ada playlist</h2>
          <p className="text-sm text-text-secondary">Buat playlist pertama untuk mulai menyusun koleksi lagu.</p>
        </GlassSurface>
      )}

      {creating && (
        <PlaylistFormModal
          onClose={() => setCreating(false)}
          onSaved={(playlist) => {
            setPlaylists((current) => [{ ...playlist, songs_count: 0 }, ...current]);
            setCreating(false);
          }}
        />
      )}
    </div>
  );
}
