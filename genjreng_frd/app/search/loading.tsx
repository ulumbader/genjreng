export default function SearchLoading() {
  return (
    <div className="flex flex-col gap-4 animate-pulse">
      <div className="h-12 w-full rounded-xl bg-bg-elevated" />
      <div className="h-6 w-1/4 rounded bg-bg-elevated" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-12 rounded-xl bg-bg-elevated" />
      ))}
    </div>
  );
}
