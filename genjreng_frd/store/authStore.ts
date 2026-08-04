import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, ApiError } from "@/lib/api";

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

/**
 * Zustand auth store.
 * Persisted to localStorage under key "genjreng-auth".
 *
 * Token is stored here and read by lib/api.ts getStoredToken() for every request.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      hasHydrated: false,

      login: async (email, password) => {
        const data = await api<AuthLoginData>("/auth/login", {
          method: "POST",
          body: { email, password },
          noAuth: true,
        });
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
        set({ token: data.token, user: normalizeUser(data.user) });
      },

      logout: async () => {
        try {
          await api("/auth/logout", { method: "POST" });
        } catch {
          // Even if the API call fails, clear local session
        }
        set({ token: null, user: null });
      },

      fetchMe: async () => {
        const token = get().token;
        if (!token) return;
        try {
          const user = await api<User>("/auth/me");
          set({ user: normalizeUser(user) });
        } catch (error) {
          // Only an authentication failure invalidates the local session.
          if (error instanceof ApiError && error.status === 401) {
            set({ token: null, user: null });
            return;
          }
          throw error;
        }
      },

      clearSession: () => set({ token: null, user: null }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: "genjreng-auth",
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
      onRehydrateStorage: () => (state) => state?.setHasHydrated(true),
    },
  ),
);
