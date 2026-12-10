import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  AlertCircle,
  CheckCircle2,
  Users,
  Wrench,
  Building2,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  BarChart3,
} from 'lucide-react';
import { getDashboardSummaryRequest } from '../services/authService';
import { useSocket } from '../hooks/useSocket';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge, PriorityBadge } from '../components/ui/StatusBadge';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { CATEGORY_META, formatShortDate } from '../utils/constants';

export function AdminDashboardPage() {
  const { subscribe } = useSocket();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDashboardSummaryRequest();
      setSummary(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    return subscribe('dashboard:refresh', () => {
      fetchSummary();
    });
  }, [subscribe, fetchSummary]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="cf-card p-8 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-red-500" />
        <h2 className="mt-3 text-base font-semibold text-cf-text">Unable to load dashboard</h2>
        <p className="mt-1 text-sm text-cf-muted">{error}</p>
        <button type="button" onClick={fetchSummary} className="mt-4 cf-btn-primary">
          <RefreshCw className="h-4 w-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const stats = summary?.stats || {
    total: 0,
    pending: 0,
    overdue: 0,
    resolved: 0,
    total_students: 0,
    total_staff: 0,
    total_buildings: 0,
  };
  const categories = summary?.categories || [];
  const recent = summary?.recentReports || [];
  const maxCategoryCount = Math.max(1, ...categories.map((c) => c.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-cf-text">
            Campus Operations Overview
          </h1>
          <p className="mt-1 text-sm text-cf-muted">
            Real-time maintenance metrics, facility coverage, and incoming reports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link to="/admin/analytics" className="cf-btn-secondary flex-1 sm:flex-initial">
            <BarChart3 className="h-4 w-4" />
            <span>Analytics</span>
          </Link>
          <Link to="/admin/complaints" className="cf-btn-primary flex-1 sm:flex-initial">
            <ClipboardList className="h-4 w-4" />
            <span>Manage Tickets</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <StatCard
          title="Total Complaints"
          value={stats.total}
          helper="All campus tickets"
          icon={ClipboardList}
          tone="orange"
        />
        <StatCard
          title="Pending"
          value={stats.pending}
          helper="Open tickets across campus"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Overdue"
          value={stats.overdue}
          helper="Exceeded SLA deadline"
          icon={AlertCircle}
          tone="red"
        />
        <StatCard
          title="Resolved"
          value={stats.resolved}
          helper="Completed &amp; closed"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Active Students" value={stats.total_students} icon={Users} tone="slate" />
        <StatCard
          title="Maintenance Staff"
          value={stats.total_staff}
          icon={Wrench}
          tone="slate"
        />
        <StatCard
          title="Managed Buildings"
          value={stats.total_buildings}
          icon={Building2}
          tone="slate"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="cf-card overflow-hidden lg:col-span-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cf-border px-4 sm:px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-cf-text">Recent Reports</h2>
              <p className="text-xs text-cf-muted">Latest issues submitted across campus</p>
            </div>
            <Link
              to="/admin/complaints"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-500 dark:text-orange-400"
            >
              <span>Manage all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={ClipboardList}
                title="No complaints logged yet"
                description="Incoming student maintenance reports will appear here for triage and staff assignment."
              />
            </div>
          ) : (
            <ul className="divide-y divide-cf-border">
              {recent.map((item) => {
                const catMeta = CATEGORY_META[item.category] || CATEGORY_META.Other;
                const CatIcon = catMeta.icon;
                return (
                  <li key={item.id}>
                    <Link
                      to={`/admin/complaints/${item.id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-cf-elevated/60 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cf-elevated text-cf-muted">
                          <CatIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                              {item.ticket_number}
                            </span>
                            <span className="text-xs text-cf-muted truncate">
                              • {item.building_name}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-sm font-semibold text-cf-text">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-cf-muted">
                            {item.reporter_name || 'Student'} • {formatShortDate(item.created_at)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0 pl-0 min-[360px]:pl-12 sm:pl-0">
                        <PriorityBadge priority={item.priority} />
                        <StatusBadge status={item.status} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="cf-card p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-cf-text">Category Distribution</h2>
            <p className="mt-0.5 text-xs text-cf-muted">Breakdown by maintenance domain</p>
          </div>

          {categories.length === 0 ? (
            <p className="text-sm text-cf-muted">
              Category breakdown will populate once complaints are submitted.
            </p>
          ) : (
            <ul className="space-y-3.5">
              {categories.map((cat) => (
                <li key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-cf-text">{cat.category}</span>
                    <span className="rounded-md bg-cf-elevated px-2 py-0.5 font-semibold text-cf-text">
                      {cat.count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-cf-elevated">
                    <div
                      className="h-full rounded-full bg-orange-500 transition-all duration-300"
                      style={{ width: `${Math.round((cat.count / maxCategoryCount) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
