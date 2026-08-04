"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

/**
 * Optimistic UI guard for Artist Studio routes.
 * Laravel auth and policies remain the authorization source of truth.
 */
export function useRequireArtist() {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const fetchMe = useAuthStore((state) => state.fetchMe);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!token) {
      router.replace("/login");
      return;
    }
    if (!user) {
      void fetchMe().catch(() => undefined);
      return;
    }
    if (user && user.role !== "user") {
      router.replace("/");
    }
  }, [fetchMe, hasHydrated, router, token, user]);

  const isChecking = !hasHydrated || (token !== null && user === null);

  return {
    user,
    token,
    hasHydrated,
    isChecking,
    isArtist: hasHydrated && token !== null && user?.role === "user",
  };
}
