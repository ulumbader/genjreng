export default function AdminUsersLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-5 animate-pulse">
      <div className="h-9 w-56 rounded-xl bg-bg-elevated" />
      <div className="h-16 rounded-2xl bg-bg-elevated" />
      <div className="space-y-3 rounded-2xl border border-border-subtle p-5">
        {Array.from({ length: 7 }).map((_, index) => <div key={index} className="h-12 rounded-xl bg-bg-elevated" />)}
      </div>
    </div>
  );
}
