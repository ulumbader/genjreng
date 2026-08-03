export default function AlbumLoading() {
  return (
    <div className="flex flex-col gap-8 pb-8 animate-pulse">
      {/* Hero skeleton */}
      <section className="relative -mx-4 md:-mx-6 lg:-mx-8 -mt-4 md:-mt-6">
        <div className="px-4 md:px-6 lg:px-8 pt-12 pb-8 flex flex-col md:flex-row gap-6 items-end">
          <div className="w-48 h-48 md:w-56 md:h-56 rounded-xl bg-bg-elevated flex-shrink-0" />
          <div className="flex flex-col gap-3 flex-1">
            <div className="h-4 w-16 rounded bg-bg-elevated" />
            <div className="h-10 w-72 rounded-lg bg-bg-elevated" />
            <div className="h-5 w-60 rounded bg-bg-elevated" />
          </div>
        </div>
      </section>

      {/* Song list skeleton */}
      <div className="flex flex-col gap-1">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-3 py-3">
            <div className="w-8 h-4 rounded bg-bg-elevated" />
            <div className="h-4 flex-1 rounded bg-bg-elevated" />
            <div className="h-4 w-12 rounded bg-bg-elevated" />
          </div>
        ))}
      </div>
    </div>
  );
}
