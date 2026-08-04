export default function StudioLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-5 animate-pulse">
      <div className="h-10 w-64 rounded-xl bg-bg-elevated" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-32 rounded-2xl bg-bg-elevated" />)}
      </div>
      <div className="h-64 rounded-2xl bg-bg-elevated" />
    </div>
  );
}
