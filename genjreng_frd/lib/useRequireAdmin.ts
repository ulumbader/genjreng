"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

/**
 * Hook that redirects to Home if the user is not logged in or not an admin.
 * Use at the top of any page component that requires admin role.
 *
 * Returns { user, token, isAdmin } so the page can conditionally render.
 */
export function useRequireAdmin() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const fetchMe = useAuthStore((s) => s.fetchMe);

  useEffect(() => {
    if (!hasHydrated) return;
    if (token === null) {
      router.replace("/login");
      return;
    }
    if (!user) {
      void fetchMe().catch(() => undefined);
      return;
    }
    if (user && user.role !== "admin") {
      router.replace("/");
    }
  }, [fetchMe, hasHydrated, token, user, router]);

  const isAdmin = hasHydrated && token !== null && user?.role === "admin";
  const isChecking = !hasHydrated || (token !== null && user === null);

  return { user, token, hasHydrated, isChecking, isAdmin };
}
