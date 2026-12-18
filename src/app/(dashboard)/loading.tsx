export default function DashboardLoading() {
  return (
    <div role="status" aria-label="加载中" className="animate-pulse space-y-5">
      <div className="h-3 w-24 rounded bg-slate-200" />
      <div className="h-9 w-48 rounded-lg bg-slate-200" />
      <div className="h-4 w-64 rounded bg-slate-200/70" />

      <div className="grid grid-cols-2 gap-3 pt-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-white ring-1 ring-slate-900/5"
          />
        ))}
      </div>

      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-24 rounded-2xl bg-white ring-1 ring-slate-900/5"
        />
      ))}
      <span className="sr-only">正在加载…</span>
    </div>
  );
}
