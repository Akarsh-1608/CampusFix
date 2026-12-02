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
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { getDashboardSummaryRequest } from '../services/authService';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge, PriorityBadge } from '../components/ui/StatusBadge';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';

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

  const stats = summary?.stats || { total: 0, pending: 0, in_progress: 0, resolved: 0 };
  const recent = summary?.recentComplaints || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user?.hostel || user?.department || 'Student Maintenance Overview'}
          </p>
        </div>
        <Link
          to="/student/complaints/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Report Issue</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Complaints"
          value={stats.total}
          helper="All requests submitted by you"
          icon={ClipboardList}
          tone="indigo"
        />
        <StatCard
          title="Pending Review"
          value={stats.pending}
          helper="Submitted, acknowledged, or assigned"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="In Progress"
          value={stats.in_progress}
          helper="Currently being worked on"
          icon={Wrench}
          tone="slate"
        />
        <StatCard
          title="Resolved"
          value={stats.resolved}
          helper="Completed and closed tickets"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
            <p className="text-xs text-slate-500">Your latest maintenance tickets</p>
          </div>
          <Link
            to="/student/complaints"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ClipboardList}
              title="No maintenance complaints yet"
              description="When you report an electrical, plumbing, Wi-Fi, or room issue, it will appear here with real-time status tracking."
              action={
                <Link
                  to="/student/complaints/new"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Submit First Complaint</span>
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Ticket</th>
                  <th className="px-6 py-3">Issue</th>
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
                        to={`/student/complaints/${item.id}`}
                        className="font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        {item.ticket_number}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      <Link
                        to={`/student/complaints/${item.id}`}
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
    </div>
  );
}
