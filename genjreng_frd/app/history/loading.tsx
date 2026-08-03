export default function HistoryLoading() {
  return (
    <div className="flex flex-col gap-3 animate-pulse">
      <div className="h-10 w-1/3 rounded-xl bg-bg-elevated" />
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-14 rounded-xl bg-bg-elevated" />
      ))}
    </div>
  );
}
