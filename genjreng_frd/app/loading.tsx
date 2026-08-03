/**
 * Loading skeleton for the Home page (glass-surface pulse).
 * Shown while the server fetches data.
 */
export default function HomeLoading() {
  return (
    <div className="flex flex-col gap-10 pb-8 animate-pulse">
      {/* Hero skeleton */}
      <section>
        <div className="h-9 w-64 rounded-lg bg-bg-elevated mb-2" />
        <div className="h-5 w-80 rounded-lg bg-bg-elevated" />
      </section>

      {/* Albums skeleton */}
      <section>
        <div className="h-6 w-40 rounded-lg bg-bg-elevated mb-4" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-surface rounded-xl p-3 flex flex-col gap-2">
              <div className="aspect-square rounded-lg bg-bg-elevated" />
              <div className="h-4 w-3/4 rounded bg-bg-elevated" />
              <div className="h-3 w-1/2 rounded bg-bg-elevated" />
            </div>
          ))}
        </div>
      </section>

      {/* Genres skeleton */}
      <section>
        <div className="h-6 w-24 rounded-lg bg-bg-elevated mb-4" />
        <div className="flex gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 w-24 rounded-xl bg-bg-elevated flex-shrink-0" />
          ))}
        </div>
      </section>

      {/* Artists skeleton */}
      <section>
        <div className="h-6 w-24 rounded-lg bg-bg-elevated mb-4" />
        <div className="flex gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className="w-28 h-28 rounded-full bg-bg-elevated" />
              <div className="h-4 w-20 rounded bg-bg-elevated" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
