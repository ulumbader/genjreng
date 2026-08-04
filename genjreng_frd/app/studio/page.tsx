"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import StudioDashboard from "@/components/studio/StudioDashboard";
import { api, ApiError } from "@/lib/api";
import { useRequireArtist } from "@/lib/useRequireArtist";
import type { StudioDashboardData } from "@/types/studio";

export default function StudioPage() {
  const { isArtist, user } = useRequireArtist();
  const [data, setData] = useState<StudioDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!isArtist) return;
    setLoading(true);
    setError("");
    try {
      setData(await api<StudioDashboardData>("/studio/dashboard"));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Dashboard Artist gagal dimuat.");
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
    return <div className="mx-auto min-h-96 max-w-6xl animate-pulse rounded-2xl bg-bg-elevated" />;
  }

  if (error || !data) {
    return (
      <GlassSurface className="mx-auto flex min-h-72 max-w-3xl flex-col items-center justify-center gap-4 rounded-2xl p-8 text-center">
        <p className="text-sm text-accent-magenta">{error || "Dashboard tidak tersedia."}</p>
        <button type="button" onClick={() => void load()} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white"><RefreshCw size={15} /> Coba Lagi</button>
      </GlassSurface>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-8">
      <header>
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">Artist Studio</p>
        <h1 className="font-display text-3xl font-bold">Halo, {data.artist?.name ?? user?.name ?? "Artist"}</h1>
        <p className="mt-2 text-sm text-text-secondary">Ringkasan katalog musik Anda di Genjreng.</p>
      </header>
      <StudioDashboard data={data} />
    </div>
  );
}
