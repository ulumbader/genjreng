import Link from "next/link";
import { Disc3, Mic2, Music2, Play, Upload } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import type { StudioDashboardData } from "@/types/studio";

export default function StudioDashboard({ data }: { data: StudioDashboardData }) {
  const stats = [
    { label: "Album", value: data.stats.albums_count, icon: Disc3, color: "text-accent-purple" },
    { label: "Lagu", value: data.stats.songs_count, icon: Music2, color: "text-accent-magenta" },
    { label: "Total diputar", value: data.stats.total_play_count, icon: Play, color: "text-accent-orange" },
  ];

  return (
    <div className="space-y-6">
      {!data.artist && (
        <GlassSurface className="rounded-2xl border-accent-magenta/20 p-6">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-magenta">Selesaikan profil</p>
              <h2 className="mt-2 font-display text-xl font-semibold">Buat identitas Artist Anda</h2>
              <p className="mt-1 max-w-xl text-sm leading-6 text-text-secondary">
                Siapkan nama dan bio artist sebelum membuat album atau mengunggah musik.
              </p>
            </div>
            <Link href="/studio/profile" className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent-magenta px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110">
              <Mic2 size={17} /> Buat Profil Artist
            </Link>
          </div>
        </GlassSurface>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <GlassSurface key={label} className="rounded-2xl p-5">
            <Icon size={20} className={color} />
            <p className="mt-4 font-mono text-3xl font-semibold tabular-nums">{value.toLocaleString("id-ID")}</p>
            <p className="mt-1 text-sm text-text-secondary">{label}</p>
          </GlassSurface>
        ))}
      </div>

      <GlassSurface className="rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold">Mulai berkarya</h2>
            <p className="mt-1 text-sm text-text-secondary">Kelola katalog atau unggah musik baru.</p>
          </div>
          <p className="text-xs text-text-secondary">
            Audio maks. {data.upload_limits.audio.max_mb} MB · Cover maks. {data.upload_limits.cover.max_mb} MB
          </p>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Link href="/studio/upload" className="flex items-center gap-3 rounded-xl bg-accent-magenta px-4 py-3 text-sm font-semibold text-white hover:brightness-110"><Upload size={18} /> Upload Musik</Link>
          <Link href="/studio/albums" className="flex items-center gap-3 rounded-xl border border-border-subtle px-4 py-3 text-sm font-medium hover:bg-bg-elevated"><Disc3 size={18} /> Kelola Album</Link>
          <Link href="/studio/songs" className="flex items-center gap-3 rounded-xl border border-border-subtle px-4 py-3 text-sm font-medium hover:bg-bg-elevated"><Music2 size={18} /> Kelola Musik</Link>
        </div>
      </GlassSurface>
    </div>
  );
}
