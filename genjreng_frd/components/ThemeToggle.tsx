"use client";

import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

/**
 * Simple dark/light toggle button.
 * Uses the Zustand theme store which also syncs the data-theme attribute
 * on <html> and persists the choice to localStorage.
 */
export default function ThemeToggle() {
  const { theme, toggle } = useThemeStore();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Beralih ke light mode" : "Beralih ke dark mode"}
      className="inline-flex items-center justify-center rounded-full p-2
                 bg-bg-elevated border border-border-subtle
                 text-text-primary hover:text-accent-magenta
                 transition-colors duration-200 cursor-pointer"
    >
      {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
