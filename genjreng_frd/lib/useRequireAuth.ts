"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

/**
 * Hook that redirects to /login if no auth token is present.
 * Use at the top of any page component that requires authentication.
 *
 * Returns { user, token, isLoading } so the page can show a skeleton
 * while checking auth on first mount.
 */
export function useRequireAuth() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);

  useEffect(() => {
    if (hasHydrated && token === null) {
      router.replace("/login");
    }
  }, [hasHydrated, token, router]);

  return {
    user,
    token,
    hasHydrated,
    isChecking: !hasHydrated,
    isAuthenticated: hasHydrated && token !== null,
  };
}
