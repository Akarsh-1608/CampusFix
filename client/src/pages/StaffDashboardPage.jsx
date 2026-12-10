import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Wrench,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  Bell,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { getDashboardSummaryRequest } from '../services/authService';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge, PriorityBadge } from '../components/ui/StatusBadge';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { CATEGORY_META, formatShortDate } from '../utils/constants';

export function StaffDashboardPage() {
  const { user } = useAuth();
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
      setError(err.response?.data?.message || 'Failed to load staff workload.');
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
    assigned: 0,
    active_tasks: 0,
    completed_tasks: 0,
    overdue_assignments: 0,
  };
  const recent = summary?.recentAssignments || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-cf-text">
            Maintenance Workload
          </h1>
          <p className="mt-1 text-sm text-cf-muted break-words">
            {user?.fullName}
            {user?.staffSpecialization ? ` • Specialization: ${user.staffSpecialization}` : ''}
          </p>
        </div>
        <Link to="/staff/complaints" className="cf-btn-primary w-full sm:w-auto shrink-0">
          <ClipboardList className="h-4 w-4" />
          <span>Open Task Queue</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <StatCard
          title="Assigned"
          value={stats.assigned}
          helper="Total tickets assigned"
          icon={ClipboardList}
          tone="orange"
        />
        <StatCard
          title="Active Tasks"
          value={stats.active_tasks}
          helper="Pending acceptance or in work"
          icon={Wrench}
          tone="amber"
        />
        <StatCard
          title="Completed"
          value={stats.completed_tasks}
          helper="Resolved &amp; closed"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Overdue"
          value={stats.overdue_assignments}
          helper="Past SLA target"
          icon={AlertCircle}
          tone="red"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="cf-card overflow-hidden lg:col-span-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cf-border px-4 sm:px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-cf-text">Recent Assigned Tasks</h2>
              <p className="text-xs text-cf-muted">Tickets awaiting acceptance or active work</p>
            </div>
            <Link
              to="/staff/complaints"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-500 dark:text-orange-400"
            >
              <span>View queue</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Wrench}
                title="No active maintenance assignments"
                description="New campus issues assigned to you by facility administrators will appear here."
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
                      to={`/staff/complaints/${item.id}`}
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
                            {item.category} • Updated {formatShortDate(item.updated_at)}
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

        <aside className="space-y-4">
          <section className="cf-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-cf-text">Quick Actions</h2>
            <div className="space-y-2">
              <Link
                to="/staff/complaints"
                className="flex items-center justify-between rounded-xl border border-orange-500/20 bg-orange-500/10 px-3.5 py-3 text-sm font-semibold text-orange-700 dark:text-orange-300 hover:bg-orange-500/15 transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <ClipboardList className="h-4 w-4" />
                  <span>View Assigned Queue</span>
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/staff/notifications"
                className="flex items-center justify-between rounded-xl border border-cf-border bg-cf-bg px-3.5 py-3 text-sm font-medium text-cf-text hover:bg-cf-elevated transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="h-4 w-4 text-cf-muted" />
                  <span>Assignment Alerts</span>
                </span>
                <ArrowRight className="h-4 w-4 text-cf-muted" />
              </Link>
              <Link
                to="/staff/profile"
                className="flex items-center justify-between rounded-xl border border-cf-border bg-cf-bg px-3.5 py-3 text-sm font-medium text-cf-text hover:bg-cf-elevated transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <UserCircle className="h-4 w-4 text-cf-muted" />
                  <span>Contact &amp; Profile</span>
                </span>
                <ArrowRight className="h-4 w-4 text-cf-muted" />
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
