"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Disc3, LayoutDashboard, ListMusic, Mic2, Music2, Users } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

const items = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/genres", label: "Genres", icon: ListMusic },
  { href: "/admin/artists", label: "Artists", icon: Mic2 },
  { href: "/admin/albums", label: "Albums", icon: Disc3 },
  { href: "/admin/songs", label: "Songs", icon: Music2 },
];

export default function AdminNav() {
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);

  if (user?.role !== "admin") return null;

  return (
    <nav
      aria-label="Navigasi Admin"
      className="sticky top-0 z-30 -mx-4 mb-5 overflow-x-auto border-y border-border-subtle bg-bg-base/90 px-4 py-2 backdrop-blur-xl scrollbar-hide md:-mx-6 md:px-6 lg:-mx-8 lg:px-8"
    >
      <div className="mx-auto flex w-max min-w-full gap-1 lg:max-w-6xl">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin"
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-bg-elevated text-text-primary"
                  : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
              }`}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
