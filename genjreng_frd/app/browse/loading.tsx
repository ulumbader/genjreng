/**
 * Loading skeleton for Browse page.
 */
export default function BrowseLoading() {
  return (
    <div className="flex flex-col gap-8 pb-8 animate-pulse">
      <section>
        <div className="h-9 w-48 rounded-lg bg-bg-elevated mb-2" />
        <div className="h-5 w-72 rounded-lg bg-bg-elevated" />
      </section>

      <div className="flex gap-2 flex-wrap">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 w-20 rounded-xl bg-bg-elevated" />
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-xl bg-bg-elevated p-3 flex flex-col gap-2">
            <div className="aspect-square rounded-lg bg-bg-base" />
            <div className="h-4 w-3/4 rounded bg-bg-base" />
            <div className="h-3 w-1/2 rounded bg-bg-base" />
          </div>
        ))}
      </div>
    </div>
  );
}
