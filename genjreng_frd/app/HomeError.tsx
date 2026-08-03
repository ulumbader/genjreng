"use client";

import { useRouter } from "next/navigation";
import { AlertCircle, RefreshCw } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";

/**
 * Client error fallback for the Home page.
 * Shows a message and a retry button.
 */
export default function HomeError() {
  const router = useRouter();

  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <GlassSurface className="rounded-2xl p-8 max-w-sm w-full flex flex-col items-center gap-4 text-center">
        <AlertCircle size={40} className="text-accent-magenta" />
        <h2 className="font-display text-xl font-semibold">
          Gagal memuat data
        </h2>
        <p className="text-sm text-text-secondary">
          Tidak dapat terhubung ke server. Pastikan backend berjalan
          dan coba lagi.
        </p>
        <button
          type="button"
          onClick={() => router.refresh()}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl
                     bg-accent-magenta text-white text-sm font-medium
                     hover:brightness-110 active:scale-[0.98]
                     transition-all cursor-pointer"
        >
          <RefreshCw size={16} />
          Coba Lagi
        </button>
      </GlassSurface>
    </div>
  );
}
