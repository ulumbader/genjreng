export default function PlaylistLoading() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 animate-pulse">
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="aspect-[4/5] rounded-2xl bg-bg-elevated" />
      ))}
    </div>
  );
}
