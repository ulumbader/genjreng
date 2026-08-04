"use client";

import RecommendationRail from "@/components/home/RecommendationRail";
import type { RecommendationSong } from "@/types/recommendation";

export type QuickPlaySong = RecommendationSong;

interface QuickPlaySectionProps {
  songs: QuickPlaySong[];
  /** Kept for compatibility; RecommendationRail resolves media centrally. */
  storageUrl?: string;
}

/** Compatibility wrapper for older Home imports; the reusable rail owns UI/player logic. */
export default function QuickPlaySection({ songs }: QuickPlaySectionProps) {
  return (
    <RecommendationRail
      title="Sedang Populer"
      subtitle="Lagu yang paling sering diputar di Genjreng."
      items={songs.map((song) => ({ song }))}
    />
  );
}
