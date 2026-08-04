import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { api, ApiError, registerAuthTokenProvider } from "@/lib/api";
import { usePlayerStore } from "@/store/playerStore";

/* ------------------------------------------------------------------ */
/*  Types — based on API.md Auth responses                            */
/* ------------------------------------------------------------------ */

export interface AuthArtist {
  id: number;
  name: string;
  bio: string | null;
  image: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  role: "user" | "admin";
  is_active: boolean;
  artist: AuthArtist | null;
  created_at?: string;
  updated_at?: string;
}

interface AuthLoginData {
  user: User;
  token: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  hasHydrated: boolean;

  /** POST /auth/login */
  login: (email: string, password: string) => Promise<void>;
  /** POST /auth/register */
  register: (
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string,
  ) => Promise<void>;
  /** POST /auth/logout */
  logout: () => Promise<void>;
  /** GET /auth/me — refresh user data */
  fetchMe: () => Promise<void>;
  /** Clear local state without calling API */
  clearSession: () => void;
  /** Internal hydration marker used by protected route hooks. */
  setHasHydrated: (value: boolean) => void;
}

export { ApiError };

function normalizeUser(
  user: Partial<User> & Pick<User, "id" | "name" | "email" | "role">,
): User {
  return {
    ...user,
    avatar: user.avatar ?? null,
    is_active: user.is_active ?? true,
    artist: user.artist ?? null,
  };
}

let markAuthHydrated: ((value: boolean) => void) | null = null;

function releasePrivatePlayerQueue(activeToken: string | null) {
  usePlayerStore.getState().releasePrivateQueue(activeToken);
}

function getSafeBrowserStorage() {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable during server rendering.");
  }

  return {
    getItem: (name: string) => {
      try {
        return window.localStorage.getItem(name);
      } catch {
        return null;
      }
    },
    setItem: (name: string, value: string) => {
      try {
        window.localStorage.setItem(name, value);
      } catch {
        // An unavailable storage backend keeps the session memory-only.
      }
    },
    removeItem: (name: string) => {
      try {
        window.localStorage.removeItem(name);
      } catch {
        // Nothing else is required when storage cannot be mutated.
      }
    },
  };
}

/**
 * Zustand auth store.
 * Persisted to localStorage under key "genjreng-auth".
 *
 * Token is stored here and read by lib/api.ts getStoredToken() for every request.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => {
      markAuthHydrated = (value) => set({ hasHydrated: value });

      return {
        token: null,
        user: null,
        hasHydrated: false,

        login: async (email, password) => {
          const data = await api<AuthLoginData>("/auth/login", {
            method: "POST",
            body: { email, password },
            noAuth: true,
          });
          releasePrivatePlayerQueue(data.token);
          set({ token: data.token, user: normalizeUser(data.user) });
        },

        register: async (name, email, password, passwordConfirmation) => {
          const data = await api<AuthLoginData>("/auth/register", {
            method: "POST",
            body: {
              name,
              email,
              password,
              password_confirmation: passwordConfirmation,
            },
            noAuth: true,
          });
          releasePrivatePlayerQueue(data.token);
          set({ token: data.token, user: normalizeUser(data.user) });
        },

        logout: async () => {
          const token = get().token;
          // Remove private UI immediately; do not keep account data visible while
          // the best-effort token revocation request is in flight.
          releasePrivatePlayerQueue(null);
          set({ token: null, user: null });
          if (!token) return;

          try {
            await api("/auth/logout", {
              method: "POST",
              authToken: token,
            });
          } catch {
            // Local logout already succeeded even if token revocation fails.
          }
        },

        fetchMe: async () => {
          const token = get().token;
          if (!token) return;
          try {
            const user = await api<User>("/auth/me", { authToken: token });
            if (get().token !== token) return;
            set({ user: normalizeUser(user) });
          } catch (error) {
            if (get().token !== token) return;
            // Only an authentication failure invalidates the local session.
            if (error instanceof ApiError && error.status === 401) {
              releasePrivatePlayerQueue(null);
              set({ token: null, user: null });
              return;
            }
            throw error;
          }
        },

        clearSession: () => {
          releasePrivatePlayerQueue(null);
          set({ token: null, user: null });
        },
        setHasHydrated: (value) => set({ hasHydrated: value }),
      };
    },
    {
      name: "genjreng-auth",
      storage: createJSONStorage(getSafeBrowserStorage),
      partialize: (state) => ({ token: state.token, user: state.user }),
      merge: (persisted, current) => {
        const stored = persisted as Partial<AuthState>;
        return {
          ...current,
          ...stored,
          user: stored.user ? normalizeUser(stored.user) : null,
          hasHydrated: false,
        };
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setHasHydrated(true);
        } else if (typeof window !== "undefined") {
          // Corrupt/unavailable storage must degrade to a guest session rather
          // than leave auth-dependent client islands in an endless skeleton.
          markAuthHydrated?.(true);
        }
      },
    },
  ),
);

registerAuthTokenProvider(() => useAuthStore.getState().token);
