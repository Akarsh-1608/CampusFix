import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import {
  getAnalyticsOverviewRequest,
  getCategoryAnalyticsRequest,
  getResolutionTimeRequest,
} from '../../services/analyticsService';
import { StatCard } from '../../components/ui/StatCard';
import { DashboardSkeleton } from '../../components/ui/Skeleton';

export function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [resolutionTime, setResolutionTime] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, cats, resTime] = await Promise.all([
        getAnalyticsOverviewRequest(days),
        getCategoryAnalyticsRequest(),
        getResolutionTimeRequest(days),
      ]);
      setOverview(ov);
      setCategories(cats);
      setResolutionTime(resTime);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load maintenance analytics.');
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
      <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-red-500" />
        <p className="mt-2 text-sm text-slate-700">{error}</p>
        <button
          type="button"
          onClick={loadAnalytics}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const summary = overview?.summary || {
    total: 0,
    openCount: 0,
    resolvedCount: 0,
    overdueCount: 0,
    resolutionRate: 0,
    avgResolutionHours: 0,
  };

  const maxCategoryTotal = Math.max(1, ...categories.map((c) => c.total));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Maintenance Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            SLA resolution performance, category demand, and building hotspots.
          </p>
        </div>

        <select
          aria-label="Select analytics time window"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 focus:border-indigo-600 focus:outline-none"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last 365 days</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Complaints"
          value={summary.total}
          helper={`${summary.recentPeriodTotal || 0} in last ${days} days`}
          icon={BarChart3}
          tone="indigo"
        />
        <StatCard
          title="Resolution Rate"
          value={`${summary.resolutionRate}%`}
          helper={`${summary.resolvedCount} resolved / closed`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Avg Resolution Time"
          value={`${summary.avgResolutionHours}h`}
          helper="Hours from submission to resolution"
          icon={Clock}
          tone="slate"
        />
        <StatCard
          title="Overdue Open Tickets"
          value={summary.overdueCount}
          helper={`${summary.openCount} currently open`}
          icon={AlertCircle}
          tone="red"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Category Breakdown */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Complaints by Category</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Volume, open backlog, and overdue count per maintenance domain
          </p>

          {categories.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">No complaint data recorded yet.</p>
          ) : (
            <div className="mt-5 space-y-4">
              {categories.map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">{cat.category}</span>
                    <span className="text-xs text-slate-500">
                      {cat.total} total • {cat.openCount} open • {cat.overdueCount} overdue
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${Math.round((cat.total / maxCategoryTotal) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Resolution Time by Priority */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Resolution Time by Priority</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Average, minimum, and maximum hours to resolve
          </p>

          {!resolutionTime?.byPriority || resolutionTime.byPriority.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              Resolution time metrics will populate once tickets are resolved.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="text-left text-xs font-medium uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Priority</th>
                    <th className="py-2.5 pr-4">Resolved</th>
                    <th className="py-2.5 pr-4">Avg (hrs)</th>
                    <th className="py-2.5">Min / Max</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resolutionTime.byPriority.map((row) => (
                    <tr key={row.priority}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{row.priority}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{row.resolvedCount}</td>
                      <td className="py-2.5 pr-4 font-semibold text-indigo-700">
                        {row.avgHours}h
                      </td>
                      <td className="py-2.5 text-xs text-slate-500">
                        {row.minHours}h – {row.maxHours}h
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Buildings */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Facility Hotspots</h2>
          <p className="mt-0.5 text-xs text-slate-500">Complaints distribution across buildings</p>

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="text-left text-xs font-medium uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Building</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Total</th>
                  <th className="py-2.5">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(overview?.topBuildings || []).map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">
                      {b.name} <span className="text-xs text-slate-400">({b.code})</span>
                    </td>
                    <td className="py-2.5 pr-4 capitalize text-slate-600">{b.type}</td>
                    <td className="py-2.5 pr-4 font-semibold text-slate-800">
                      {b.totalComplaints}
                    </td>
                    <td className="py-2.5 text-amber-700 font-medium">{b.openComplaints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Staff Resolution Performance */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Staff Performance &amp; Load</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Active tasks, completed tickets, and average turnaround
          </p>

          {(overview?.staffPerformance || []).length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">No active maintenance staff found.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="text-left text-xs font-medium uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Staff Member</th>
                    <th className="py-2.5 pr-4">Active</th>
                    <th className="py-2.5 pr-4">Resolved</th>
                    <th className="py-2.5">Avg Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.staffPerformance.map((st) => (
                    <tr key={st.id}>
                      <td className="py-2.5 pr-4">
                        <p className="font-medium text-slate-900">{st.fullName}</p>
                        {st.specialization && (
                          <p className="text-xs text-slate-500">{st.specialization}</p>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 text-amber-700 font-medium">{st.activeTasks}</td>
                      <td className="py-2.5 pr-4 text-emerald-700 font-medium">
                        {st.resolvedTasks}
                      </td>
                      <td className="py-2.5 text-slate-600">{st.avgResolutionHours}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
