"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Search,
  Volume2,
  Library,
  Heart,
  Clock,
  ShieldCheck,
  LogIn,
  LogOut,
  User as UserIcon,
  LayoutDashboard,
  Upload,
  Disc3,
  Music2,
  Mic2,
} from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuthStore } from "@/store/authStore";

const mainNav = [
  { href: "/", label: "Home", icon: Home },
  { href: "/horeg", label: "Horeg", icon: Volume2 },
  { href: "/search", label: "Search", icon: Search },
  { href: "/playlist", label: "Playlist", icon: Library },
  { href: "/liked", label: "Liked Songs", icon: Heart },
  { href: "/history", label: "History", icon: Clock },
];

const studioNav = [
  { href: "/studio", label: "Artist Studio", icon: LayoutDashboard },
  { href: "/studio/upload", label: "Upload Musik", icon: Upload },
  { href: "/studio/albums", label: "Album Saya", icon: Disc3 },
  { href: "/studio/songs", label: "Musik Saya", icon: Music2 },
  { href: "/studio/profile", label: "Profil Artist", icon: Mic2 },
];

/**
 * Desktop sidebar (≥1024px).
 * Uses GlassSurface from Stage 2 as background.
 * Shows login/register links when not authenticated,
 * or user info + logout when authenticated.
 * Admin slot shown when user.role === "admin".
 */
export default function Sidebar() {
  const pathname = usePathname();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const isLoggedIn = !!token;
  const isAdmin = user?.role === "admin";
  const isArtist = user?.role === "user";

  return (
    <GlassSurface
      as="aside"
      className="hidden lg:flex flex-col fixed top-0 left-0 bottom-20
                 w-60 z-40 py-6 px-4 gap-1 overflow-y-auto scrollbar-hide"
    >
      {/* Logo */}
      <Link
        href="/"
        className="font-display text-xl font-bold tracking-tight px-3 mb-6
                   text-text-primary hover:text-accent-magenta transition-colors"
      >
        Genjreng
      </Link>

      {/* Main nav */}
      <nav className="flex flex-col gap-1">
        {mainNav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                         transition-colors duration-150
                         ${active
                  ? "bg-bg-elevated text-text-primary"
                  : "text-text-secondary hover:text-text-primary hover:bg-bg-elevated"
                }`}
            >
              <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Admin slot — shown only when user has admin role */}
      {isArtist && (
        <>
          <div className="h-px bg-border-subtle mx-3 my-3" />
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-text-secondary">
            Studio
          </p>
          <nav className="flex flex-col gap-1" aria-label="Navigasi Artist Studio">
            {studioNav.map(({ href, label, icon: Icon }) => {
              const active = href === "/studio"
                ? pathname === href
                : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                    active
                      ? "bg-bg-elevated text-text-primary"
                      : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                  }`}
                >
                  <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
                  {label}
                </Link>
              );
            })}
          </nav>
        </>
      )}

      {isAdmin && (
        <>
          <div className="h-px bg-border-subtle mx-3 my-3" />
          <nav>
            <Link
              href="/admin"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                         transition-colors duration-150
                         ${pathname.startsWith("/admin")
                  ? "bg-bg-elevated text-text-primary"
                  : "text-text-secondary hover:text-text-primary hover:bg-bg-elevated"
                }`}
            >
              <ShieldCheck size={20} strokeWidth={1.8} />
              Admin
            </Link>
          </nav>
        </>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Auth section + Theme toggle at bottom */}
      <div className="flex flex-col gap-3 pt-2 border-t border-border-subtle px-1">
        {isLoggedIn ? (
          /* Logged in: user info + logout */
          <div className="flex items-center gap-3 px-2">
            {/* Avatar placeholder */}
            <div className="w-8 h-8 rounded-full bg-bg-elevated border border-border-subtle
                            flex items-center justify-center flex-shrink-0">
              <UserIcon size={16} className="text-text-secondary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate text-text-primary">
                {user?.name ?? "User"}
              </p>
              <p className="text-[11px] truncate text-text-secondary">
                {user?.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              aria-label="Logout"
              className="p-1.5 rounded-lg text-text-secondary hover:text-accent-magenta
                         hover:bg-bg-elevated transition-colors cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          /* Not logged in: login/register links */
          <div className="flex flex-col gap-1">
            <Link
              href="/login"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                         transition-colors duration-150
                         ${pathname === "/login"
                  ? "bg-bg-elevated text-text-primary"
                  : "text-text-secondary hover:text-text-primary hover:bg-bg-elevated"
                }`}
            >
              <LogIn size={20} strokeWidth={1.8} />
              Masuk
            </Link>
            <Link
              href="/register"
              className="flex items-center justify-center gap-2 mx-2 px-3 py-2
                         rounded-xl text-sm font-medium
                         bg-accent-magenta text-white
                         hover:brightness-110 transition-all"
            >
              Daftar
            </Link>
          </div>
        )}

        {/* Theme toggle */}
        <div className="flex items-center justify-between px-2">
          <span className="text-xs text-text-secondary">Tema</span>
          <ThemeToggle />
        </div>
      </div>
    </GlassSurface>
  );
}
