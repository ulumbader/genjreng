"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User as UserIcon,
  Mail,
  ShieldCheck,
  Calendar,
  LogOut,
  ArrowRight,
  Mic2,
} from "lucide-react";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { useAuthStore, type User } from "@/store/authStore";
import GlassSurface from "@/components/GlassSurface";
import ThemeToggle from "@/components/ThemeToggle";
import { useThemeStore } from "@/store/themeStore";

/**
 * Helper: get initials from a name string (max 2 chars).
 */
function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/**
 * Helper: format ISO date to human-readable locale string.
 */
function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, token, isChecking } = useRequireAuth();
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const logout = useAuthStore((s) => s.logout);
  const { theme } = useThemeStore();

  const [fullUser, setFullUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Fetch fresh user data (includes created_at, avatar) on mount
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setLoadError("");
      void fetchMe()
        .then(() => {
          if (cancelled) return;
          // After fetchMe updates the store, read from it
          const updated = useAuthStore.getState().user;
          setFullUser(updated);
        })
        .catch((error) => {
          if (!cancelled) {
            setLoadError(error instanceof Error ? error.message : "Profil gagal diperbarui.");
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [token, fetchMe]);

  // Fallback to store user while loading
  const displayUser = fullUser ?? user;

  if (isChecking) {
    return <div className="min-h-[60vh] animate-pulse rounded-2xl bg-bg-elevated" />;
  }
  if (!token) return null; // Redirecting via useRequireAuth

  const isAdmin = displayUser?.role === "admin";
  const initials = displayUser?.name ? getInitials(displayUser.name) : "?";

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-2xl mx-auto">
      {/* Page header */}
      <h1 className="font-display text-2xl md:text-3xl font-bold text-text-primary mb-8">
        Profil & Pengaturan
      </h1>

      {loading ? (
        /* Loading skeleton */
        <GlassSurface className="rounded-2xl p-6 md:p-8 animate-pulse">
          <div className="flex items-center gap-5 mb-8">
            <div className="w-20 h-20 rounded-full bg-bg-elevated" />
            <div className="flex-1 space-y-3">
              <div className="h-5 w-40 bg-bg-elevated rounded" />
              <div className="h-4 w-56 bg-bg-elevated rounded" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-4 w-full bg-bg-elevated rounded" />
            <div className="h-4 w-3/4 bg-bg-elevated rounded" />
            <div className="h-4 w-1/2 bg-bg-elevated rounded" />
          </div>
        </GlassSurface>
      ) : (
        <div className="flex flex-col gap-6">
          {/* User info card */}
          <GlassSurface className="rounded-2xl p-6 md:p-8">
            {/* Avatar + Name + Email */}
            <div className="flex items-center gap-5 mb-8">
              {/* Avatar with initials fallback — never shows broken image */}
              <div
                className="w-20 h-20 rounded-full flex-shrink-0 flex items-center justify-center
                           text-2xl font-bold font-display
                           bg-gradient-to-br from-accent-magenta to-accent-purple text-white
                           select-none"
              >
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-semibold text-text-primary truncate">
                  {displayUser?.name ?? "—"}
                </h2>
                <p className="text-sm text-text-secondary truncate">
                  {displayUser?.email ?? "—"}
                </p>
                {isAdmin && (
                  <span
                    className="inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full
                               text-xs font-medium bg-accent-purple/15 text-accent-purple"
                  >
                    <ShieldCheck size={12} />
                    Admin
                  </span>
                )}
              </div>
            </div>

            {/* Detail fields */}
            <div className="space-y-4">
              <InfoRow
                icon={<UserIcon size={18} />}
                label="Nama"
                value={displayUser?.name ?? "—"}
              />
              <InfoRow
                icon={<Mail size={18} />}
                label="Email"
                value={displayUser?.email ?? "—"}
              />
              <InfoRow
                icon={<ShieldCheck size={18} />}
                label="Role"
                value={displayUser?.role === "admin" ? "Admin" : "Artist"}
              />
              {displayUser?.created_at && (
                <InfoRow
                  icon={<Calendar size={18} />}
                  label="Bergabung"
                  value={formatDate(displayUser.created_at)}
                />
              )}
            </div>
            {loadError && (
              <p role="status" className="mt-5 text-sm text-accent-magenta">
                {loadError}
              </p>
            )}
          </GlassSurface>

          {/* Admin shortcut — only for admin role */}
          {isAdmin && (
            <GlassSurface className="rounded-2xl p-5">
              <button
                type="button"
                onClick={() => router.push("/admin")}
                className="flex items-center justify-between w-full gap-3
                           text-text-primary hover:text-accent-magenta transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck size={20} />
                  <div className="text-left">
                    <p className="text-sm font-medium">Panel Admin</p>
                    <p className="text-xs text-text-secondary">
                      Kelola genre, artis, album, dan lagu
                    </p>
                  </div>
                </div>
                <ArrowRight size={18} className="text-text-secondary" />
              </button>
            </GlassSurface>
          )}

          {!isAdmin && (
            <GlassSurface className="rounded-2xl p-5">
              <button
                type="button"
                onClick={() => router.push("/studio")}
                className="flex w-full items-center justify-between gap-3 text-text-primary transition-colors hover:text-accent-magenta"
              >
                <div className="flex items-center gap-3">
                  <Mic2 size={20} />
                  <div className="text-left">
                    <p className="text-sm font-medium">Artist Studio</p>
                    <p className="text-xs text-text-secondary">
                      Kelola profil artist, album, dan musik Anda
                    </p>
                  </div>
                </div>
                <ArrowRight size={18} className="text-text-secondary" />
              </button>
            </GlassSurface>
          )}

          {/* Theme setting */}
          <GlassSurface className="rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-text-primary">Tema Tampilan</span>
                <span className="text-xs text-text-secondary capitalize">
                  {theme === "dark" ? "Gelap" : "Terang"}
                </span>
              </div>
              <ThemeToggle />
            </div>
          </GlassSurface>

          {/* Logout button */}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl
                       text-sm font-medium
                       bg-accent-magenta/10 text-accent-magenta
                       hover:bg-accent-magenta hover:text-white
                       border border-accent-magenta/20
                       transition-all duration-200 cursor-pointer"
          >
            <LogOut size={18} />
            Keluar dari Akun
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-component: info row                                            */
/* ------------------------------------------------------------------ */

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-text-secondary flex-shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-text-secondary">{label}</p>
        <p className="text-sm text-text-primary truncate">{value}</p>
      </div>
    </div>
  );
}
