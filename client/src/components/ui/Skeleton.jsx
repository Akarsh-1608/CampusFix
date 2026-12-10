export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="h-7 w-40 sm:w-56 rounded-lg bg-cf-elevated" />
          <div className="h-4 w-28 sm:w-36 rounded bg-cf-elevated" />
        </div>
        <div className="h-10 w-28 sm:w-32 rounded-xl bg-cf-elevated shrink-0" />
      </div>
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="cf-card p-5">
            <div className="h-3.5 w-24 rounded bg-cf-elevated" />
            <div className="mt-3 h-7 w-14 rounded bg-cf-elevated" />
            <div className="mt-2 h-3 w-32 rounded bg-cf-elevated" />
          </div>
        ))}
      </div>
      <div className="cf-card p-6">
        <div className="h-5 w-40 rounded bg-cf-elevated" />
        <div className="mt-4 space-y-3">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-14 rounded-xl bg-cf-elevated" />
          ))}
        </div>
      </div>
    </div>
  );
}
