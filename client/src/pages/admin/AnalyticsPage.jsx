import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { StatCard } from '../../components/ui/StatCard';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  getAnalyticsOverviewRequest,
  getCategoryAnalyticsRequest,
  getResolutionTimeRequest,
} from '../../services/analyticsService';

export function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [resolutionData, setResolutionData] = useState({ byPriority: [], dailyTrend: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, cats, res] = await Promise.all([
        getAnalyticsOverviewRequest(days),
        getCategoryAnalyticsRequest(),
        getResolutionTimeRequest(days),
      ]);
      setOverview(ov);
      setCategories(cats || []);
      setResolutionData(res || { byPriority: [], dailyTrend: [] });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load analytics metrics');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="cf-card p-6 border-red-500/30 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
        <p className="font-semibold">Analytics error</p>
        <p className="mt-1">{error}</p>
        <button type="button" onClick={loadAnalytics} className="cf-btn-secondary mt-3">
          Retry
        </button>
      </div>
    );
  }

  const summary = overview?.summary || {};
  const maxCategoryTotal = Math.max(1, ...categories.map((c) => c.total || 0));

  return (
    <div className="cf-page-enter space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-cf-text">
            Operations Analytics
          </h1>
          <p className="mt-1 text-sm text-cf-muted">
            Resolution velocity, category demand, building hotspots, and staff SLA output.
          </p>
        </div>

        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="cf-select w-full sm:w-44"
          aria-label="Analytics time range"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last 365 days</option>
        </select>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Complaints"
          value={summary.total ?? 0}
          helper={`${summary.recentPeriodTotal ?? 0} reported in last ${days}d`}
          icon={BarChart3}
          tone="orange"
        />
        <StatCard
          title="Resolution Rate"
          value={`${summary.resolutionRate ?? 0}%`}
          helper={`${summary.resolvedCount ?? 0} resolved or closed`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Avg Resolution Time"
          value={`${summary.avgResolutionHours ?? 0}h`}
          helper="Created to resolved average"
          icon={Clock}
          tone="blue"
        />
        <StatCard
          title="Overdue Open"
          value={summary.overdueCount ?? 0}
          helper={`${summary.openCount ?? 0} total open tickets`}
          icon={AlertTriangle}
          tone="red"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Category Demand */}
        <section className="cf-card p-6 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-cf-text">Category Breakdown</h2>
              <p className="text-xs text-cf-muted">Total, open, and resolved volume per trade</p>
            </div>
            <TrendingUp className="h-4 w-4 text-orange-600 dark:text-orange-400" />
          </div>

          {categories.length === 0 ? (
            <p className="text-sm text-cf-muted py-4">No category data recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {categories.map((cat) => {
                const pct = Math.round(((cat.total || 0) / maxCategoryTotal) * 100);
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-cf-text">{cat.category}</span>
                      <span className="text-cf-muted">
                        <strong className="text-cf-text">{cat.total}</strong> total ·{' '}
                        {cat.openCount} open · {cat.resolvedCount} resolved
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-cf-elevated">
                      <div
                        className="h-full rounded-full bg-orange-600 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Status & Priority SLA */}
        <section className="cf-card p-6 lg:col-span-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-cf-text">Status Mix</h2>
            <p className="text-xs text-cf-muted">Live pipeline distribution</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(overview?.statusBreakdown || []).map((row) => (
                <div
                  key={row.status}
                  className="flex items-center gap-2 rounded-xl border border-cf-border bg-cf-elevated/40 px-3 py-1.5"
                >
                  <StatusBadge status={row.status} />
                  <span className="text-xs font-bold text-cf-text">{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-cf-border pt-4">
            <h3 className="text-sm font-semibold text-cf-text">Resolution Speed by Priority</h3>
            <div className="mt-3 space-y-2.5">
              {resolutionData.byPriority?.length > 0 ? (
                resolutionData.byPriority.map((row) => (
                  <div
                    key={row.priority}
                    className="flex items-center justify-between rounded-xl border border-cf-border bg-cf-elevated/40 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-cf-text">{row.priority}</span>
                      <span className="ml-2 text-cf-muted">
                        ({row.resolvedCount} resolved)
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-orange-600 dark:text-orange-400">
                      {row.avgHours}h avg
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-cf-muted">No resolved complaints in range yet.</p>
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Buildings */}
        <section className="cf-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-orange-600 dark:text-orange-400" />
            <h2 className="text-base font-semibold text-cf-text">Building Hotspots</h2>
          </div>

          {overview?.topBuildings?.length > 0 ? (
            <div className="divide-y divide-cf-border">
              {overview.topBuildings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-cf-text">
                      {b.name} <span className="text-xs text-cf-muted">({b.code})</span>
                    </p>
                    <p className="text-xs capitalize text-cf-muted">{b.type}</p>
                  </div>
                  <div className="text-right text-xs shrink-0">
                    <p className="font-semibold text-cf-text">{b.totalComplaints} total</p>
                    <p className="text-amber-600 dark:text-amber-400">
                      {b.openComplaints} open
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-cf-muted">No building complaints recorded yet.</p>
          )}
        </section>

        {/* Staff Performance */}
        <section className="cf-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-cf-text">Staff Resolution Output</h2>

          {overview?.staffPerformance?.length > 0 ? (
            <div className="divide-y divide-cf-border">
              {overview.staffPerformance.map((st) => (
                <div
                  key={st.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-cf-text">{st.fullName}</p>
                    <p className="text-xs text-cf-muted truncate">
                      {st.specialization || 'General maintenance'}
                    </p>
                  </div>
                  <div className="text-right text-xs shrink-0">
                    <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {st.resolvedTasks} resolved
                    </p>
                    <p className="text-cf-muted">
                      {st.activeTasks} active · {st.avgResolutionHours}h avg
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-cf-muted">No staff assignment metrics yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
