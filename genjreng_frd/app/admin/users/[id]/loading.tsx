export default function AdminUserDetailLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-pulse">
      <div className="h-9 w-56 rounded-xl bg-bg-elevated" />
      <div className="grid gap-5 md:grid-cols-[1fr_18rem]">
        <div className="h-96 rounded-2xl bg-bg-elevated" />
        <div className="h-72 rounded-2xl bg-bg-elevated" />
      </div>
    </div>
  );
}
