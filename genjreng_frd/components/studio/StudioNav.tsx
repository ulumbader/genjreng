"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Disc3, LayoutDashboard, Mic2, Music2, Upload } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

const items = [
  { href: "/studio", label: "Dashboard", icon: LayoutDashboard },
  { href: "/studio/upload", label: "Upload Musik", icon: Upload },
  { href: "/studio/albums", label: "Album Saya", icon: Disc3 },
  { href: "/studio/songs", label: "Musik Saya", icon: Music2 },
  { href: "/studio/profile", label: "Profil Artist", icon: Mic2 },
];

export default function StudioNav() {
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);

  if (user?.role !== "user") return null;

  return (
    <nav
      aria-label="Navigasi Artist Studio"
      className="sticky top-0 z-30 -mx-4 mb-5 overflow-x-auto border-y border-border-subtle bg-bg-base/90 px-4 py-2 backdrop-blur-xl scrollbar-hide md:-mx-6 md:px-6 lg:hidden"
    >
      <div className="flex w-max min-w-full gap-1">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/studio"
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
