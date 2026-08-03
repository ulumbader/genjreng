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

  useEffect(() => {
    if (token === null) {
      router.replace("/login");
      return;
    }
    if (user && user.role !== "admin") {
      alert("Akses ditolak. Halaman ini hanya untuk admin.");
      router.replace("/");
    }
  }, [token, user, router]);

  const isAdmin = token !== null && user?.role === "admin";

  return { user, token, isAdmin };
}
