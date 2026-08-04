"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Library, Heart, Clock, User as UserIcon, Volume2, LayoutDashboard } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

const baseTabs = [
  { href: "/", label: "Home", icon: Home },
  { href: "/horeg", label: "Horeg", icon: Volume2 },
  { href: "/search", label: "Search", icon: Search },
  { href: "/playlist", label: "Playlist", icon: Library },
];

const authOnlyTabs = [
  { href: "/liked", label: "Liked", icon: Heart },
  { href: "/history", label: "History", icon: Clock },
];

/**
 * Mobile bottom tab bar (<1024px).
 * Minimal nav: Home, Search, Library, Now Playing.
 * When logged in: adds Liked and History tabs.
 * Adds a profile/login icon at the end for auth access on mobile.
 */
export default function BottomTabBar() {
  const pathname = usePathname();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  const isLoggedIn = !!token;

  // On mobile, the last tab is Profile (logged in) or Login (logged out)
  const profileTab = isLoggedIn
    ? { href: "/profile", label: "Profil", icon: UserIcon }
    : { href: "/login", label: "Masuk", icon: UserIcon };

  const studioTab = { href: "/studio", label: "Studio", icon: LayoutDashboard };
  const roleTabs = user?.role === "user" ? [studioTab] : [];
  const allTabs = isLoggedIn
    ? [...baseTabs, ...roleTabs, ...authOnlyTabs, profileTab]
    : [...baseTabs, profileTab];

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-50
                  bg-bg-base/60 backdrop-blur-xl backdrop-saturate-150
                   border-t border-border-subtle
                   flex items-center justify-start overflow-x-auto
                   h-16 px-2 scrollbar-hide"
      aria-label="Navigasi utama"
    >
      {allTabs.map(({ href, label, icon: Icon }) => {
        const active = href === "/studio"
          ? pathname === href || pathname.startsWith("/studio/")
          : pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-[4.25rem] flex-1 flex-col items-center justify-center gap-0.5
                       px-2 py-1.5 rounded-xl text-[11px] font-medium
                       transition-colors duration-150
                       ${active
                ? "text-accent-magenta"
                : "text-text-secondary hover:text-text-primary"
              }`}
          >
            <Icon size={22} strokeWidth={active ? 2.2 : 1.6} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
