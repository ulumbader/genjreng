export default function ArtistLoading() {
  return (
    <div className="flex flex-col gap-8 pb-8 animate-pulse">
      {/* Hero skeleton */}
      <section className="relative -mx-4 md:-mx-6 lg:-mx-8 -mt-4 md:-mt-6">
        <div className="px-4 md:px-6 lg:px-8 pt-12 pb-8 flex flex-col md:flex-row gap-6 items-end">
          <div className="w-44 h-44 md:w-52 md:h-52 rounded-full bg-bg-elevated flex-shrink-0" />
          <div className="flex flex-col gap-3 flex-1">
            <div className="h-4 w-16 rounded bg-bg-elevated" />
            <div className="h-10 w-64 rounded-lg bg-bg-elevated" />
            <div className="h-5 w-80 rounded bg-bg-elevated" />
            <div className="h-4 w-24 rounded bg-bg-elevated" />
          </div>
        </div>
      </section>

      {/* Albums skeleton */}
      <section>
        <div className="h-6 w-32 rounded bg-bg-elevated mb-4" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-xl bg-bg-elevated p-3 flex flex-col gap-2">
              <div className="aspect-square rounded-lg bg-bg-base" />
              <div className="h-4 w-3/4 rounded bg-bg-base" />
              <div className="h-3 w-1/2 rounded bg-bg-base" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
