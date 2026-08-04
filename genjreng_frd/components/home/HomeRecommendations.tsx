"use client";

import { AlertCircle, RotateCw } from "lucide-react";
import RecommendationRail from "@/components/home/RecommendationRail";
import RecommendationSkeleton from "@/components/home/RecommendationSkeleton";
import { useHomeRecommendations } from "@/hooks/useHomeRecommendations";
import { selectRecommendationSource } from "@/lib/recommendations";
import type { RecommendationFailureKind, RecommendationSong } from "@/types/recommendation";

interface HomeRecommendationsProps {
  popularSongs: readonly RecommendationSong[];
}

const FAILURE_MESSAGES: Record<RecommendationFailureKind, string> = {
  malformed: "Format rekomendasi tidak dapat dibaca. Sedang menampilkan musik populer.",
  network: "Rekomendasi personal belum dapat dijangkau. Sedang menampilkan musik populer.",
  rate_limit: "Terlalu banyak permintaan rekomendasi. Coba lagi sebentar lagi.",
  server: "Rekomendasi personal sedang bermasalah. Sedang menampilkan musik populer.",
};

export default function HomeRecommendations({ popularSongs }: HomeRecommendationsProps) {
  const recommendation = useHomeRecommendations();
  const sectionCount = recommendation.data?.sections.length ?? 0;
  const requestStatus = recommendation.status === "success"
    ? "success"
    : recommendation.status === "error"
      ? "error"
      : "loading";
  const source = selectRecommendationSource({
    hasHydrated: recommendation.status !== "hydrating",
    isAuthenticated: recommendation.isAuthenticated,
    requestStatus,
    sectionCount,
  });

  if (source === "loading") return <RecommendationSkeleton />;

  if (source === "personalized" && recommendation.data) {
    return (
      <div className="flex flex-col gap-9">
        {recommendation.data.sections.map((section) => (
          <RecommendationRail
            key={section.key}
            title={section.title}
            subtitle={section.subtitle}
            items={section.items}
            privateQueue
          />
        ))}
      </div>
    );
  }

  const hasFailure = recommendation.status === "error" && recommendation.failure;
  const emptyPersonalResponse = recommendation.status === "success" && sectionCount === 0;

  return (
    <div className="flex flex-col gap-4">
      {(hasFailure || emptyPersonalResponse) && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-3 text-sm text-text-secondary sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex items-start gap-2">
            <AlertCircle aria-hidden="true" size={17} className="mt-0.5 shrink-0 text-accent-orange" />
            <span>
              {hasFailure
                ? FAILURE_MESSAGES[recommendation.failure as RecommendationFailureKind]
                : "Rekomendasi personal belum tersedia. Sedang menampilkan musik populer."}
            </span>
          </span>
          {hasFailure && (
            <button
              type="button"
              onClick={recommendation.retry}
              className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-border-subtle px-3 py-2 font-medium text-text-primary transition-colors hover:bg-bg-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base sm:self-auto"
            >
              <RotateCw aria-hidden="true" size={14} />
              Coba Lagi
            </button>
          )}
        </div>
      )}

      {popularSongs.length > 0 ? (
        <RecommendationRail
          title="Sedang Populer"
          subtitle="Lagu yang paling sering diputar di Genjreng."
          items={popularSongs.map((song) => ({ song }))}
        />
      ) : hasFailure ? null : (
        <p role="status" className="rounded-xl border border-border-subtle bg-bg-elevated p-4 text-sm text-text-secondary">
          Belum ada lagu yang dapat ditampilkan.
        </p>
      )}
    </div>
  );
}
