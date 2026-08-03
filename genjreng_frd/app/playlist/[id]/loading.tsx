export default function PlaylistDetailLoading() {
  return (
    <div className="flex flex-col gap-6 animate-pulse">
      <div className="flex gap-6"><div className="size-40 rounded-2xl bg-bg-elevated" /><div className="flex-1 space-y-3 pt-8"><div className="h-8 w-1/2 rounded bg-bg-elevated" /><div className="h-4 w-2/3 rounded bg-bg-elevated" /></div></div>
      {Array.from({ length: 7 }).map((_, index) => <div key={index} className="h-12 rounded-xl bg-bg-elevated" />)}
    </div>
  );
}
