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
} from 'lucide-react';
import { getDashboardSummaryRequest } from '../services/authService';
import { useSocket } from '../hooks/useSocket';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge, PriorityBadge } from '../components/ui/StatusBadge';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';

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
      <div className="rounded-xl border border-red-200 bg-white p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-red-500" />
        <h2 className="mt-3 text-base font-semibold text-slate-900">Unable to load dashboard</h2>
        <p className="mt-1 text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={fetchSummary}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Campus Operations Overview
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Real-time maintenance metrics, facility coverage, and incoming reports.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Complaints"
          value={stats.total}
          helper="All recorded campus tickets"
          icon={ClipboardList}
          tone="indigo"
        />
        <StatCard
          title="Pending Complaints"
          value={stats.pending}
          helper="Open tickets across campus"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Overdue Complaints"
          value={stats.overdue}
          helper="Exceeded SLA deadline"
          icon={AlertCircle}
          tone="red"
        />
        <StatCard
          title="Resolved Tickets"
          value={stats.resolved}
          helper="Completed & closed issues"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Active Students"
          value={stats.total_students}
          icon={Users}
          tone="slate"
        />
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
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Reports</h2>
              <p className="text-xs text-slate-500">Latest issues submitted across campus</p>
            </div>
            <Link
              to="/admin/complaints"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Manage all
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
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Ticket</th>
                    <th className="px-6 py-3">Title</th>
                    <th className="px-6 py-3">Building</th>
                    <th className="px-6 py-3">Priority</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {recent.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs text-slate-600">
                        <Link
                          to={`/admin/complaints/${item.id}`}
                          className="font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                          {item.ticket_number}
                        </Link>
                      </td>
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        <Link
                          to={`/admin/complaints/${item.id}`}
                          className="hover:text-indigo-600"
                        >
                          {item.title}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-6 py-3.5 text-slate-600">
                        {item.building_name}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3.5">
                        <PriorityBadge priority={item.priority} />
                      </td>
                      <td className="whitespace-nowrap px-6 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Category Distribution</h2>
          <p className="mt-0.5 text-xs text-slate-500">Breakdown by maintenance domain</p>

          {categories.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              Category breakdown will populate once complaints are submitted.
            </p>
          ) : (
            <ul className="mt-5 space-y-3">
              {categories.map((cat) => (
                <li key={cat.category} className="flex items-center justify-between text-sm">
                  <span className="text-slate-700">{cat.category}</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">
                    {cat.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
