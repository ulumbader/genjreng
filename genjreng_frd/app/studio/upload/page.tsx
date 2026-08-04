"use client";

import { LoaderCircle } from "lucide-react";
import QuickMusicUpload from "@/components/studio/upload/QuickMusicUpload";
import { useRequireArtist } from "@/lib/useRequireArtist";

export default function StudioUploadPage() {
  const { isArtist, isChecking } = useRequireArtist();

  if (isChecking || !isArtist) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-text-secondary">
        <LoaderCircle className="animate-spin" size={20} /> Memeriksa akses Artist…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-4 md:py-8">
      <header>
        <p className="text-sm font-medium text-accent-magenta">Artist Studio</p>
        <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">Upload Musik</h1>
        <p className="mt-2 max-w-2xl text-text-secondary">
          Buat single dengan empat langkah utama atau tambahkan beberapa lagu ke album tanpa mengisi form panjang.
        </p>
      </header>
      <QuickMusicUpload />
    </div>
  );
}

