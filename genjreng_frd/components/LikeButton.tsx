"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { isLikedVisible } from "@/lib/likedState";
import { useAuthStore } from "@/store/authStore";
import { useLikedStore } from "@/store/likedStore";

interface LikeButtonProps {
  songId: number;
  /** Optional song title for a more descriptive accessible name. */
  songTitle?: string;
  /** Size of the heart icon in px */
  size?: number;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Reusable like button (heart icon).
 *
 * Reads liked state from the global `likedStore` (hydrated once in AppShell
 * from GET /likes) so the heart stays red across page reloads.
 *
 * Toggling calls `likedStore.toggle()` which:
 *  1. Applies an optimistic update immediately (no spinner needed)
 *  2. Calls POST /likes on the server
 *  3. Reconciles with server response
 *  4. Rolls back on error
 *
 * Requires login — returns null when not authenticated.
 */
export default function LikeButton({
  songId,
  songTitle,
  size = 14,
  className = "",
}: LikeButtonProps) {
  const token = useAuthStore((s) => s.token);
  const liked = useLikedStore((s) => s.likedIds.has(songId));
  const pending = useLikedStore((s) => s.pendingSongIds.has(songId));
  const hydrated = useLikedStore((s) => s.hydrated);
  const hydrationError = useLikedStore((s) => s.hydrationError);
  const identityToken = useLikedStore((s) => s.identityToken);
  const hydrate = useLikedStore((s) => s.hydrate);
  const toggle = useLikedStore((s) => s.toggle);
  const [loading, setLoading] = useState(false);

  if (!token) return null;
  const authToken = token;
  const ready = identityToken === authToken && hydrated;
  const failed = identityToken === authToken && hydrationError !== null;
  const visibleLiked = isLikedVisible(liked, hydrated, identityToken, authToken);

  async function handleClick() {
    if (loading || pending) return;
    setLoading(true);
    try {
      if (!ready) {
        await hydrate(authToken);
        return;
      }
      await toggle(songId, authToken);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading || pending || (!ready && !failed)}
      aria-busy={loading || pending || (!ready && !failed)}
      aria-label={failed
        ? `Coba lagi memuat status suka${songTitle ? ` untuk ${songTitle}` : " lagu"}`
        : `${visibleLiked ? "Hapus suka" : "Sukai"}${songTitle ? ` ${songTitle}` : " lagu"}`}
      title={failed ? hydrationError : undefined}
      className={`p-1 transition-colors duration-150 cursor-pointer
                  ${visibleLiked
                    ? "text-accent-magenta"
                    : "text-text-secondary hover:text-accent-magenta"
                  }
                  ${loading || pending || !ready ? "opacity-50" : ""}
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta
                  ${className}`}
    >
      <Heart
        size={size}
        fill={visibleLiked ? "currentColor" : "none"}
        strokeWidth={visibleLiked ? 0 : 1.8}
      />
    </button>
  );
}
