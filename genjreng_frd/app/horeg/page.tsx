"use client";
import { Volume2 } from "lucide-react";
export default function HoregPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <Volume2 size={48} className="text-accent-magenta/40" />
      <h1 className="font-display text-2xl font-bold text-text-primary">
        Horeg
      </h1>
      <p className="text-text-secondary text-sm">
        Halaman ini masih kosong.
      </p>
    </div>
  );
}