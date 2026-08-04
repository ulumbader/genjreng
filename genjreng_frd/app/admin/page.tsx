"use client";

import Link from "next/link";
import { Music, Mic2, Disc3, ListMusic, Users } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import { useRequireAdmin } from "@/lib/useRequireAdmin";

const links = [
  { href: "/admin/users", label: "Users", icon: Users, desc: "Kelola akun dan hubungan artist" },
  { href: "/admin/genres", label: "Genres", icon: ListMusic, desc: "Kelola genre musik" },
  { href: "/admin/artists", label: "Artists", icon: Mic2, desc: "Kelola data artis" },
  { href: "/admin/albums", label: "Albums", icon: Disc3, desc: "Kelola album" },
  { href: "/admin/songs", label: "Songs", icon: Music, desc: "Kelola lagu" },
];

export default function AdminDashboardPage() {
  const { isAdmin } = useRequireAdmin();

  if (!isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-text-secondary">Memeriksa akses…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold mb-2">Admin Panel</h1>
      <p className="text-text-secondary mb-8">Kelola data musik Genjreng.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {links.map(({ href, label, icon: Icon, desc }) => (
          <Link key={href} href={href} className="group">
            <GlassSurface className="rounded-xl p-6 transition-all duration-200 group-hover:border-accent-magenta/40 group-hover:scale-[1.02]">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent-magenta/10 text-accent-magenta">
                  <Icon size={24} />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold">{label}</h2>
                  <p className="text-sm text-text-secondary">{desc}</p>
                </div>
              </div>
            </GlassSurface>
          </Link>
        ))}
      </div>
    </div>
  );
}
