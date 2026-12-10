import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  PlusCircle,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  Bell,
  UserCircle,
  Building2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { getDashboardSummaryRequest } from '../services/authService';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge, PriorityBadge } from '../components/ui/StatusBadge';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { CATEGORY_META, COMPLAINT_CATEGORIES, formatShortDate } from '../utils/constants';

export function StudentDashboardPage() {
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
      setError(err.response?.data?.message || 'Failed to load dashboard metrics.');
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

  const stats = summary?.stats || { total: 0, pending: 0, in_progress: 0, resolved: 0 };
  const recent = summary?.recentComplaints || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-cf-text break-words">
            Welcome back, {user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-cf-muted flex items-center gap-1.5 min-w-0">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {user?.hostel || user?.department || 'Student Maintenance Overview'}
            </span>
          </p>
        </div>
        <Link to="/student/complaints/new" className="cf-btn-primary w-full sm:w-auto shrink-0">
          <PlusCircle className="h-4 w-4" />
          <span>Report an Issue</span>
        </Link>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <StatCard
          title="Total"
          value={stats.total}
          helper="All requests submitted"
          icon={ClipboardList}
          tone="orange"
        />
        <StatCard
          title="Pending"
          value={stats.pending}
          helper="Awaiting or assigned"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="In Progress"
          value={stats.in_progress}
          helper="Active technician work"
          icon={Wrench}
          tone="blue"
        />
        <StatCard
          title="Resolved"
          value={stats.resolved}
          helper="Completed &amp; closed"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      {/* Quick Category Launchpad */}
      <section className="cf-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="text-sm font-semibold text-cf-text">Quick Report by Category</h2>
            <p className="text-xs text-cf-muted">Jump straight into reporting a specific problem</p>
          </div>
          <Link
            to="/student/complaints/new"
            className="text-xs font-semibold text-orange-600 hover:text-orange-500 dark:text-orange-400 shrink-0"
          >
            All options →
          </Link>
        </div>
        <div className="grid grid-cols-2 min-[480px]:grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {COMPLAINT_CATEGORIES.map((category) => {
            const meta = CATEGORY_META[category] || CATEGORY_META.Other;
            const Icon = meta.icon;
            return (
              <Link
                key={category}
                to={`/student/complaints/new?category=${encodeURIComponent(category)}`}
                className="group flex flex-col items-center justify-center gap-2 rounded-xl border border-cf-border bg-cf-bg px-2.5 py-3 text-center hover:border-orange-500/40 hover:bg-orange-500/5 transition-all"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cf-surface border border-cf-border text-cf-text group-hover:border-orange-500/30 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-xs font-medium text-cf-text leading-tight">{category}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Main Content Split: Recent Activity + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="cf-card overflow-hidden lg:col-span-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cf-border px-4 sm:px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-cf-text">Recent Issue Activity</h2>
              <p className="text-xs text-cf-muted">Your latest maintenance requests and updates</p>
            </div>
            <Link
              to="/student/complaints"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-500 dark:text-orange-400"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={ClipboardList}
                title="No maintenance complaints yet"
                description="When you report an electrical, plumbing, Wi-Fi, or room issue, it will appear here with real-time status tracking."
                action={
                  <Link to="/student/complaints/new" className="cf-btn-primary">
                    <PlusCircle className="h-4 w-4" />
                    <span>Submit First Complaint</span>
                  </Link>
                }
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
                      to={`/student/complaints/${item.id}`}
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

        {/* Quick Actions */}
        <aside className="space-y-4">
          <section className="cf-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-cf-text">Quick Actions</h2>
            <div className="space-y-2">
              <Link
                to="/student/complaints/new"
                className="flex items-center justify-between rounded-xl border border-orange-500/20 bg-orange-500/10 px-3.5 py-3 text-sm font-semibold text-orange-700 dark:text-orange-300 hover:bg-orange-500/15 transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <PlusCircle className="h-4 w-4" />
                  <span>New Maintenance Request</span>
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/student/complaints"
                className="flex items-center justify-between rounded-xl border border-cf-border bg-cf-bg px-3.5 py-3 text-sm font-medium text-cf-text hover:bg-cf-elevated transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <ClipboardList className="h-4 w-4 text-cf-muted" />
                  <span>Track All My Issues</span>
                </span>
                <ArrowRight className="h-4 w-4 text-cf-muted" />
              </Link>
              <Link
                to="/student/notifications"
                className="flex items-center justify-between rounded-xl border border-cf-border bg-cf-bg px-3.5 py-3 text-sm font-medium text-cf-text hover:bg-cf-elevated transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="h-4 w-4 text-cf-muted" />
                  <span>Notification Center</span>
                </span>
                <ArrowRight className="h-4 w-4 text-cf-muted" />
              </Link>
              <Link
                to="/student/profile"
                className="flex items-center justify-between rounded-xl border border-cf-border bg-cf-bg px-3.5 py-3 text-sm font-medium text-cf-text hover:bg-cf-elevated transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <UserCircle className="h-4 w-4 text-cf-muted" />
                  <span>Update Hostel &amp; Profile</span>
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
