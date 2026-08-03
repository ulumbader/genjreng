"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useLikedStore } from "@/store/likedStore";

interface LikeButtonProps {
  songId: number;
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
  size = 14,
  className = "",
}: LikeButtonProps) {
  const token = useAuthStore((s) => s.token);
  const liked = useLikedStore((s) => s.likedIds.has(songId));
  const toggle = useLikedStore((s) => s.toggle);
  const [loading, setLoading] = useState(false);

  if (!token) return null;

  async function handleClick() {
    if (loading) return;
    setLoading(true);
    try {
      await toggle(songId);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      aria-label={liked ? "Unlike" : "Like"}
      className={`p-1 transition-colors duration-150 cursor-pointer
                  ${liked
                    ? "text-accent-magenta"
                    : "text-text-secondary hover:text-accent-magenta"
                  }
                  ${loading ? "opacity-50" : ""}
                  ${className}`}
    >
      <Heart
        size={size}
        fill={liked ? "currentColor" : "none"}
        strokeWidth={liked ? 0 : 1.8}
      />
    </button>
  );
}
