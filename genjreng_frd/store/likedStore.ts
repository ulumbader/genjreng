import { create } from "zustand";
import { api, apiPaginated } from "@/lib/api";

/* ------------------------------------------------------------------ */
/*  Types — based on API.md GET /likes response                       */
/* ------------------------------------------------------------------ */

interface LikeEntry {
  id: number;
  song: {
    id: number;
    title: string;
    stream_url: string;
  };
  created_at: string;
}

interface LikedState {
  /** Set of song IDs that the current user has liked. */
  likedIds: Set<number>;

  /**
   * Whether the initial fetch from GET /likes has been completed.
   * Prevents duplicate fetches.
   */
  hydrated: boolean;

  /**
   * Fetch all liked song IDs from GET /api/v1/likes.
   * Should be called once after auth is confirmed (e.g. in AppShell).
   * Safe to call multiple times — no-ops if already hydrated.
   */
  hydrate: () => Promise<void>;

  /**
   * Toggle like state for a song by calling POST /api/v1/likes.
   * Applies optimistic update immediately, rolls back on error.
   * Returns the new liked state.
   */
  toggle: (songId: number) => Promise<boolean>;

  /**
   * Check if a song is liked.
   * Convenience selector — same as `likedIds.has(songId)`.
   */
  isLiked: (songId: number) => boolean;

  /**
   * Reset store to initial state (call on logout).
   */
  reset: () => void;
}

export const useLikedStore = create<LikedState>()((set, get) => ({
  likedIds: new Set<number>(),
  hydrated: false,

  hydrate: async () => {
    // No-op if already fetched — avoids duplicate requests on re-renders
    if (get().hydrated) return;

    try {
      // Mark hydrated before the request to prevent concurrent calls
      set({ hydrated: true });

      // Fetch page 1 to find out total pages
      const first = await apiPaginated<LikeEntry[]>("/likes?per_page=100");
      const allEntries = [...first.data];

      // If there are more pages, fetch them all in parallel
      if (first.meta.last_page > 1) {
        const pageNumbers = Array.from(
          { length: first.meta.last_page - 1 },
          (_, i) => i + 2,
        );
        const rest = await Promise.all(
          pageNumbers.map((page) =>
            apiPaginated<LikeEntry[]>(`/likes?per_page=100&page=${page}`).then((r) => r.data),
          ),
        );
        allEntries.push(...rest.flat());
      }

      const ids = new Set(allEntries.map((entry) => entry.song.id));
      set({ likedIds: ids });
    } catch {
      // On error, reset hydrated so next call can retry
      set({ hydrated: false });
    }
  },

  toggle: async (songId: number) => {
    const prev = get().likedIds;

    // Optimistic update
    const next = new Set(prev);
    const wasLiked = next.has(songId);
    if (wasLiked) {
      next.delete(songId);
    } else {
      next.add(songId);
    }
    set({ likedIds: next });

    try {
      const result = await api<{ liked: boolean; song_id: number }>("/likes", {
        method: "POST",
        body: { song_id: songId },
      });

      // Reconcile with server truth in case it differs from optimistic update
      const confirmed = new Set(get().likedIds);
      if (result.liked) {
        confirmed.add(songId);
      } else {
        confirmed.delete(songId);
      }
      set({ likedIds: confirmed });

      return result.liked;
    } catch {
      // Roll back optimistic update on error
      set({ likedIds: prev });
      return wasLiked;
    }
  },

  isLiked: (songId: number) => get().likedIds.has(songId),

  reset: () => set({ likedIds: new Set<number>(), hydrated: false }),
}));
