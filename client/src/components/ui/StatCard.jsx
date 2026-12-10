export function StatCard({ title, value, helper, icon: Icon, tone = 'orange' }) {
  const toneStyles = {
    orange: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    red: 'bg-red-500/10 text-red-600 dark:text-red-400',
    blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    slate: 'bg-cf-elevated text-cf-muted',
  };

  return (
    <div className="cf-card-interactive p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-cf-muted truncate">
            {title}
          </p>
          <p className="mt-1.5 sm:mt-2 text-xl sm:text-2xl font-bold tracking-tight text-cf-text">
            {value}
          </p>
          {helper && (
            <p className="mt-1 text-xs text-cf-muted line-clamp-2 sm:truncate">{helper}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`rounded-xl p-2 sm:p-2.5 shrink-0 ${toneStyles[tone] || toneStyles.orange}`}
          >
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
