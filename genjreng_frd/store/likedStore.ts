import { create } from "zustand";
import { api, apiPaginated } from "@/lib/api";
import { AsyncKeyLock } from "@/lib/asyncKeyLock";
import { rollbackLikedMembership } from "@/lib/likedState";
import { collectSequentialPages } from "@/lib/sequentialPagination";
import { useAuthStore } from "@/store/authStore";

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
  likedIds: Set<number>;
  pendingSongIds: Set<number>;
  hydrated: boolean;
  hydrationError: string | null;
  identityToken: string | null;
  hydrate: (token: string) => Promise<void>;
  toggle: (songId: number, token: string) => Promise<boolean>;
  isLiked: (songId: number) => boolean;
  reset: () => void;
}

interface ActiveHydration {
  token: string;
  controller: AbortController;
  promise: Promise<void>;
}

let activeHydration: ActiveHydration | null = null;
const toggleLock = new AsyncKeyLock<string, boolean>();

function tokenIsCurrent(token: string): boolean {
  return useAuthStore.getState().token === token;
}

/**
 * Per-session liked IDs. Hydration and mutations are pinned to a token so a
 * late response from account A cannot enter account B's in-memory state.
 */
export const useLikedStore = create<LikedState>()((set, get) => ({
  likedIds: new Set<number>(),
  pendingSongIds: new Set<number>(),
  hydrated: false,
  hydrationError: null,
  identityToken: null,

  hydrate: (token) => {
    if (get().identityToken === token && get().hydrated) return Promise.resolve();
    if (activeHydration?.token === token) return activeHydration.promise;

    activeHydration?.controller.abort();
    const controller = new AbortController();
    set({
      likedIds: new Set<number>(),
      pendingSongIds: new Set<number>(),
      hydrated: false,
      hydrationError: null,
      identityToken: token,
    });

    const promise = (async () => {
      try {
        const first = await apiPaginated<LikeEntry[]>("/likes?page=1", {
          authToken: token,
          signal: controller.signal,
        });

        const requestIsCurrent = () => (
          !controller.signal.aborted
          && activeHydration?.controller === controller
          && get().identityToken === token
          && tokenIsCurrent(token)
        );
        const allEntries = await collectSequentialPages(
          {
            data: first.data,
            currentPage: first.meta.current_page,
            lastPage: first.meta.last_page,
          },
          async (page) => {
            const response = await apiPaginated<LikeEntry[]>(`/likes?page=${page}`, {
              authToken: token,
              signal: controller.signal,
            });
            return {
              data: response.data,
              currentPage: response.meta.current_page,
              lastPage: response.meta.last_page,
            };
          },
          requestIsCurrent,
        );

        if (!allEntries || !requestIsCurrent()) {
          return;
        }

        set({
          likedIds: new Set(allEntries.map((entry) => entry.song.id)),
          hydrated: true,
          hydrationError: null,
        });
      } catch {
        if (
          !controller.signal.aborted
          && activeHydration?.controller === controller
          && get().identityToken === token
          && tokenIsCurrent(token)
        ) {
          set({
            hydrated: false,
            hydrationError: "Status suka gagal dimuat. Coba lagi.",
          });
        }
      } finally {
        if (activeHydration?.controller === controller) activeHydration = null;
      }
    })();

    activeHydration = { token, controller, promise };
    return promise;
  },

  toggle: async (songId, token) => {
    if (get().identityToken !== token || !get().hydrated) {
      await get().hydrate(token);
    }
    if (
      get().identityToken !== token
      || !get().hydrated
      || !tokenIsCurrent(token)
    ) {
      return get().likedIds.has(songId);
    }

    const lockKey = `${token}:${songId}`;
    return toggleLock.run(lockKey, async () => {
      if (
        get().identityToken !== token
        || !get().hydrated
        || !tokenIsCurrent(token)
      ) {
        return get().likedIds.has(songId);
      }

      const pendingSongIds = new Set(get().pendingSongIds);
      pendingSongIds.add(songId);
      set({ pendingSongIds });

      const wasLiked = get().likedIds.has(songId);
      const optimistic = new Set(get().likedIds);
      if (wasLiked) optimistic.delete(songId);
      else optimistic.add(songId);
      set({ likedIds: optimistic });

      try {
        const result = await api<{ liked: boolean; song_id: number }>("/likes", {
          method: "POST",
          body: { song_id: songId },
          authToken: token,
        });

        if (get().identityToken !== token || !tokenIsCurrent(token)) return result.liked;

        const confirmed = new Set(get().likedIds);
        if (result.liked) confirmed.add(songId);
        else confirmed.delete(songId);
        set({ likedIds: confirmed });
        return result.liked;
      } catch {
        if (get().identityToken === token && tokenIsCurrent(token)) {
          set({
            likedIds: rollbackLikedMembership(get().likedIds, songId, wasLiked),
          });
        }
        return wasLiked;
      } finally {
        if (get().identityToken === token) {
          const remaining = new Set(get().pendingSongIds);
          remaining.delete(songId);
          set({ pendingSongIds: remaining });
        }
      }
    });
  },

  isLiked: (songId) => get().likedIds.has(songId),

  reset: () => {
    activeHydration?.controller.abort();
    activeHydration = null;
    set({
      likedIds: new Set<number>(),
      pendingSongIds: new Set<number>(),
      hydrated: false,
      hydrationError: null,
      identityToken: null,
    });
  },
}));
