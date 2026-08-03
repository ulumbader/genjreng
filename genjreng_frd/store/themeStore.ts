import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "dark" | "light";

interface ThemeState {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggle: () => void;
}

/**
 * Zustand store for theme management.
 * Persisted to localStorage under key "genjreng-theme".
 *
 * The *initial* render theme is handled by the inline script in layout.tsx
 * (reading localStorage / prefers-color-scheme BEFORE hydration).
 * This store keeps the React tree in sync once hydrated and provides
 * the toggle action that also updates the DOM attribute + localStorage.
 */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: "dark", // default, overridden by persisted value
      setTheme: (theme) => {
        document.documentElement.setAttribute("data-theme", theme);
        set({ theme });
      },
      toggle: () => {
        set((state) => {
          const next = state.theme === "dark" ? "light" : "dark";
          document.documentElement.setAttribute("data-theme", next);
          return { theme: next };
        });
      },
    }),
    {
      name: "genjreng-theme",
    },
  ),
);
