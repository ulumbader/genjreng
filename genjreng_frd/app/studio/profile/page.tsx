"use client";

import { useCallback, useEffect, useState } from "react";
import { Mic2, RefreshCw } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import ArtistProfileForm from "@/components/studio/ArtistProfileForm";
import { api, ApiError } from "@/lib/api";
import { useRequireArtist } from "@/lib/useRequireArtist";
import { useAuthStore } from "@/store/authStore";
import type { StudioArtist } from "@/types/studio";

export default function StudioProfilePage() {
  const { isArtist, user } = useRequireArtist();
  const fetchMe = useAuthStore((state) => state.fetchMe);
  const [artist, setArtist] = useState<StudioArtist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    if (!isArtist) return;
    setLoading(true);
    setError("");
    try {
      setArtist(await api<StudioArtist | null>("/studio/profile"));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Profil Artist gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [isArtist]);

  useEffect(() => {
    if (!isArtist) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [isArtist, load]);

  if (!isArtist || loading) {
    return <div className="mx-auto min-h-96 max-w-3xl animate-pulse rounded-2xl bg-bg-elevated" />;
  }

  if (error) {
    return (
      <GlassSurface className="mx-auto flex min-h-72 max-w-3xl flex-col items-center justify-center gap-4 rounded-2xl p-8 text-center">
        <p className="text-sm text-accent-magenta">{error}</p>
        <button type="button" onClick={() => void load()} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white"><RefreshCw size={15} /> Coba Lagi</button>
      </GlassSurface>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <header>
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Artist Studio</p>
        <h1 className="flex items-center gap-3 font-display text-3xl font-bold"><Mic2 className="text-accent-magenta" /> Profil Artist</h1>
        <p className="mt-2 text-sm text-text-secondary">
          {artist ? "Perbarui identitas artist yang tampil kepada pendengar." : "Lengkapi profil pertama Anda untuk mulai mengelola musik."}
        </p>
      </header>

      {success && <p role="status" className="rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-400">{success}</p>}

      <ArtistProfileForm
        artist={artist}
        defaultName={user?.name ?? ""}
        onSaved={async (saved) => {
          setArtist(saved);
          setSuccess("Profil Artist berhasil disimpan.");
          await fetchMe().catch(() => undefined);
        }}
      />
    </div>
  );
}
