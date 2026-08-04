export default function RecommendationSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Memuat rekomendasi musik"
      className="min-h-[17rem]"
    >
      <span className="sr-only" role="status">Memuat rekomendasi musik.</span>
      <div className="mb-4 space-y-2">
        <div className="h-6 w-44 animate-pulse rounded-md bg-bg-elevated motion-reduce:animate-none" />
        <div className="h-4 w-72 max-w-[80vw] animate-pulse rounded bg-bg-elevated motion-reduce:animate-none" />
      </div>
      <div className="scrollbar-hide -mx-4 flex gap-3 overflow-hidden px-4 pb-3 md:-mx-6 md:gap-4 md:px-6 lg:-mx-8 lg:px-8">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} aria-hidden="true" className="w-40 shrink-0 sm:w-44 md:w-48">
            <div className="aspect-square animate-pulse rounded-2xl border border-border-subtle bg-bg-elevated motion-reduce:animate-none" />
            <div className="mt-3 h-4 w-4/5 animate-pulse rounded bg-bg-elevated motion-reduce:animate-none" />
            <div className="mt-2 h-3 w-3/5 animate-pulse rounded bg-bg-elevated motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    </section>
  );
}

