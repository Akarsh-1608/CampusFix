import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  PlusCircle,
  ClipboardList,
  AlertTriangle,
  RefreshCw,
  ArrowUpDown,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../hooks/useSocket';
import { listComplaintsRequest } from '../../services/complaintService';
import { listBuildingsRequest } from '../../services/buildingService';
import { StatusBadge, PriorityBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  formatDateTime,
} from '../../utils/constants';

export function ComplaintsListPage() {
  const { user } = useAuth();
  const { subscribe } = useSocket();
  const basePath = `/${user?.role || 'student'}/complaints`;

  const [complaints, setComplaints] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    page: 1,
    limit: 15,
    search: '',
    status: '',
    category: '',
    priority: '',
    buildingId: '',
    overdue: '',
    sortBy: 'created_at',
    sortOrder: 'desc',
  });

  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    listBuildingsRequest()
      .then(setBuildings)
      .catch(() => {});
  }, []);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await listComplaintsRequest(filters);
      setComplaints(result.items);
      setMeta(result.meta || { total: result.items.length, page: 1, limit: 15, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  useEffect(() => {
    return subscribe('complaint:updated', () => {
      fetchComplaints();
    });
  }, [subscribe, fetchComplaints]);

  function handleFilterChange(key, value) {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1,
    }));
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    handleFilterChange('search', searchInput.trim());
  }

  function clearFilters() {
    setSearchInput('');
    setFilters({
      page: 1,
      limit: 15,
      search: '',
      status: '',
      category: '',
      priority: '',
      buildingId: '',
      overdue: '',
      sortBy: 'created_at',
      sortOrder: 'desc',
    });
  }

  const pageTitle =
    user?.role === 'admin'
      ? 'All Campus Complaints'
      : user?.role === 'staff'
        ? 'Assigned Maintenance Tasks'
        : 'My Complaints';

  const pageSubtitle =
    user?.role === 'admin'
      ? 'Triage, filter, prioritize, and dispatch maintenance issues across campus.'
      : user?.role === 'staff'
        ? 'Review assignments, accept tasks, and update work progress.'
        : 'Track the status and resolution history of issues you have reported.';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{pageSubtitle}</p>
        </div>
        {user?.role === 'student' && (
          <Link
            to="/student/complaints/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Report Issue</span>
          </Link>
        )}
      </div>

      {/* Search & Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by ticket #, title, room number, or building..."
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
          >
            Search
          </button>
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Reset
          </button>
        </form>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          >
            <option value="">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) => handleFilterChange('priority', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          >
            <option value="">All Priorities</option>
            {COMPLAINT_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by building"
            value={filters.buildingId}
            onChange={(e) => handleFilterChange('buildingId', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          >
            <option value="">All Buildings</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              aria-label="Sort complaints"
              value={`${filters.sortBy}:${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(':');
                setFilters((prev) => ({ ...prev, sortBy, sortOrder, page: 1 }));
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value="created_at:desc">Newest First</option>
              <option value="created_at:asc">Oldest First</option>
              <option value="priority:desc">Highest Priority</option>
              <option value="due_at:asc">Earliest Due Date</option>
              <option value="updated_at:desc">Recently Updated</option>
            </select>
            <ArrowUpDown className="h-4 w-4 shrink-0 text-slate-400 hidden sm:block" />
          </div>
        </div>

        {(user?.role === 'admin' || user?.role === 'staff') && (
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.overdue === 'true'}
              onChange={(e) => handleFilterChange('overdue', e.target.checked ? 'true' : '')}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
            />
            <span>Show overdue tickets only</span>
          </label>
        )}
      </div>

      {/* Table / Loading / Error / Empty */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 animate-pulse">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-12 rounded bg-slate-100" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-red-500" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">Could not load complaints</h2>
          <p className="mt-1 text-sm text-slate-600">{error}</p>
          <button
            type="button"
            onClick={fetchComplaints}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No matching complaints found"
          description="Try clearing your search filters or check back once new complaints are submitted."
          action={
            user?.role === 'student' ? (
              <Link
                to="/student/complaints/new"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Report Issue</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Ticket</th>
                  <th className="px-5 py-3">Issue</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                  {user?.role === 'admin' && <th className="px-5 py-3">Assignee</th>}
                  <th className="px-5 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {complaints.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-600">
                      <Link
                        to={`${basePath}/${item.id}`}
                        className="font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        {item.ticketNumber}
                      </Link>
                      {item.isOverdue && (
                        <span className="ml-2 inline-flex rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                          OVERDUE
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 max-w-xs">
                      <Link
                        to={`${basePath}/${item.id}`}
                        className="font-medium text-slate-900 hover:text-indigo-600 line-clamp-1"
                      >
                        {item.title}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {item.buildingName}
                      {item.roomNumber ? ` • ${item.roomNumber}` : ''}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{item.category}</td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <PriorityBadge priority={item.priority} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <StatusBadge status={item.status} />
                    </td>
                    {user?.role === 'admin' && (
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                        {item.assigneeName || <span className="text-slate-400">Unassigned</span>}
                      </td>
                    )}
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                      {formatDateTime(item.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
          />
        </div>
      )}
    </div>
  );
}
