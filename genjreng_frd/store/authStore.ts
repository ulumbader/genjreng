import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, ApiError } from "@/lib/api";

/* ------------------------------------------------------------------ */
/*  Types — based on API.md Auth responses                            */
/* ------------------------------------------------------------------ */

export interface User {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  role: "user" | "admin";
  created_at?: string;
  updated_at?: string;
}

interface AuthLoginData {
  user: Pick<User, "id" | "name" | "email" | "role">;
  token: string;
}

interface AuthState {
  token: string | null;
  user: User | null;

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
}

export { ApiError };

/**
 * Zustand auth store.
 * Persisted to localStorage under key "genjreng-auth".
 *
 * Token is stored here and read by lib/api.ts getToken() for every request.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,

      login: async (email, password) => {
        const data = await api<AuthLoginData>("/auth/login", {
          method: "POST",
          body: { email, password },
          noAuth: true,
        });
        set({ token: data.token, user: { ...data.user, avatar: null } });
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
        set({ token: data.token, user: { ...data.user, avatar: null } });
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
          set({ user });
        } catch {
          // Token likely invalid — clear session
          set({ token: null, user: null });
        }
      },

      clearSession: () => set({ token: null, user: null }),
    }),
    {
      name: "genjreng-auth",
      partialize: (state) => ({ token: state.token, user: state.user }),
    },
  ),
);
