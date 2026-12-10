import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  ClipboardList,
  LayoutGrid,
  List,
  MessageSquare,
  Paperclip,
  PlusCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { PriorityBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../hooks/useSocket';
import { listBuildingsRequest } from '../../services/buildingService';
import { listComplaintsRequest } from '../../services/complaintService';
import {
  CATEGORY_META,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  formatShortDate,
} from '../../utils/constants';

const QUICK_STATUS_TABS = [
  { label: 'All', status: '', overdue: '' },
  { label: 'Submitted', status: 'Submitted', overdue: '' },
  { label: 'Assigned', status: 'Assigned', overdue: '' },
  { label: 'In Progress', status: 'In Progress', overdue: '' },
  { label: 'Resolved', status: 'Resolved', overdue: '' },
  { label: 'Reopened', status: 'Reopened', overdue: '' },
  { label: 'Overdue', status: '', overdue: 'true' },
];

export function ComplaintsListPage() {
  const { user } = useAuth();
  const { subscribe } = useSocket();

  const [complaints, setComplaints] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('cards');

  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    search: '',
    status: '',
    category: '',
    priority: '',
    buildingId: '',
    overdue: '',
    sortBy: 'created_at',
    sortOrder: 'desc',
  });

  const detailBasePath =
    user?.role === 'admin'
      ? '/admin/complaints'
      : user?.role === 'staff'
        ? '/staff/complaints'
        : '/student/complaints';

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listComplaintsRequest(filters);
      setComplaints(response.items || []);
      setMeta(response.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load complaints');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  useEffect(() => {
    let active = true;
    async function loadBuildings() {
      try {
        const list = await listBuildingsRequest();
        if (active) setBuildings(list || []);
      } catch {
        // Non-blocking filter lookup
      }
    }
    loadBuildings();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = subscribe('complaint:updated', () => {
      loadComplaints();
    });
    return unsubscribe;
  }, [subscribe, loadComplaints]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setFilters((prev) => ({
      ...prev,
      page: 1,
      search: searchInput.trim(),
    }));
  };

  const handleFilterChange = (field) => (event) => {
    const value = event.target.value;
    setFilters((prev) => ({
      ...prev,
      page: 1,
      [field]: value,
    }));
  };

  const handleQuickTab = (tab) => {
    setFilters((prev) => ({
      ...prev,
      page: 1,
      status: tab.status,
      overdue: tab.overdue,
    }));
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setFilters({
      page: 1,
      limit: 10,
      search: '',
      status: '',
      category: '',
      priority: '',
      buildingId: '',
      overdue: '',
      sortBy: 'created_at',
      sortOrder: 'desc',
    });
  };

  const pageTitle =
    user?.role === 'admin'
      ? 'All Campus Complaints'
      : user?.role === 'staff'
        ? 'Assigned Complaints'
        : 'My Complaints';

  const pageSubtitle =
    user?.role === 'admin'
      ? 'Triage incoming requests, track SLA targets, and dispatch maintenance staff.'
      : user?.role === 'staff'
        ? 'Manage your assigned work orders, update task statuses, and upload resolution proof.'
        : 'Monitor your reported maintenance issues and chat with assigned technicians.';

  const activeFilterCount = [
    filters.category,
    filters.priority,
    filters.buildingId,
    filters.search,
  ].filter(Boolean).length;

  return (
    <div className="cf-page-enter space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-cf-text">{pageTitle}</h1>
          <p className="mt-1 text-sm text-cf-muted">{pageSubtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:inline-flex items-center rounded-xl border border-cf-border bg-cf-surface p-1">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Card view"
              className={`rounded-lg p-1.5 transition-colors ${
                viewMode === 'cards'
                  ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                  : 'text-cf-muted hover:text-cf-text'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded-lg p-1.5 transition-colors ${
                viewMode === 'table'
                  ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                  : 'text-cf-muted hover:text-cf-text'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          {user?.role === 'student' && (
            <Link to="/student/complaints/new" className="cf-btn-primary">
              <PlusCircle className="h-4 w-4" />
              <span>Report Issue</span>
            </Link>
          )}
        </div>
      </div>

      {/* Quick Status Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {QUICK_STATUS_TABS.map((tab) => {
          const isActive = filters.status === tab.status && filters.overdue === tab.overdue;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => handleQuickTab(tab)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                isActive
                  ? tab.overdue
                    ? 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                    : 'border-orange-500 bg-orange-600 text-white shadow-sm'
                  : 'border-cf-border bg-cf-surface text-cf-muted hover:border-cf-border-strong hover:text-cf-text'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="cf-card p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex-1 flex flex-col min-[400px]:flex-row gap-2 min-w-0"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cf-muted" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search ticket, title, or room..."
                className="cf-input pl-9"
              />
            </div>
            <button type="submit" className="cf-btn-secondary shrink-0 px-4 w-full min-[400px]:w-auto">
              Search
            </button>
          </form>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={`cf-btn-secondary flex-1 sm:flex-initial ${
                showFilters || activeFilterCount > 0 ? 'border-orange-500/60 text-orange-600 dark:text-orange-400' : ''
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetFilters}
              className="cf-btn-secondary px-3"
              title="Reset all filters"
              aria-label="Reset all filters"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 gap-3 border-t border-cf-border pt-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              value={filters.status}
              onChange={handleFilterChange('status')}
              className="cf-select w-full"
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              {COMPLAINT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <select
              value={filters.category}
              onChange={handleFilterChange('category')}
              className="cf-select w-full"
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {COMPLAINT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              value={filters.priority}
              onChange={handleFilterChange('priority')}
              className="cf-select w-full"
              aria-label="Filter by priority"
            >
              <option value="">All Priorities</option>
              {COMPLAINT_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>

            <select
              value={filters.buildingId}
              onChange={handleFilterChange('buildingId')}
              className="cf-select w-full"
              aria-label="Filter by building"
            >
              <option value="">All Buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>

            <div className="flex gap-2 min-w-0">
              <select
                value={filters.sortBy}
                onChange={handleFilterChange('sortBy')}
                className="cf-select flex-1 min-w-0"
                aria-label="Sort by"
              >
                <option value="created_at">Newest First</option>
                <option value="updated_at">Last Updated</option>
                <option value="priority">Priority</option>
                <option value="due_at">SLA Due Date</option>
              </select>
              <select
                value={filters.sortOrder}
                onChange={handleFilterChange('sortOrder')}
                className="cf-select w-20 sm:w-24 shrink-0"
                aria-label="Sort direction"
              >
                <option value="desc">Desc</option>
                <option value="asc">Asc</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="cf-card p-5 animate-pulse space-y-3">
              <div className="flex justify-between">
                <div className="h-4 w-24 rounded bg-cf-elevated" />
                <div className="h-5 w-20 rounded-full bg-cf-elevated" />
              </div>
              <div className="h-5 w-3/4 rounded bg-cf-elevated" />
              <div className="h-4 w-1/2 rounded bg-cf-elevated" />
            </div>
          ))}
        </div>
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No complaints match your filters"
          description="Try clearing search keywords or resetting your status filters to view more tickets."
          action={
            <button type="button" onClick={handleResetFilters} className="cf-btn-secondary">
              Clear Filters
            </button>
          }
        />
      ) : (
        <div className="cf-card overflow-hidden">
          {viewMode === 'table' && (
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-cf-border bg-cf-elevated/60 text-xs font-semibold uppercase tracking-wider text-cf-muted">
                  <tr>
                    <th className="px-5 py-3.5">Issue</th>
                    <th className="px-4 py-3.5">Location</th>
                    <th className="px-4 py-3.5">Priority</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cf-border">
                  {complaints.map((item) => {
                    const CatIcon = CATEGORY_META[item.category]?.icon || ClipboardList;
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-cf-elevated/45 transition-colors"
                      >
                        <td className="px-5 py-4">
                          <Link to={`${detailBasePath}/${item.id}`} className="group block">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                                {item.ticketNumber}
                              </span>
                              {item.isOverdue && (
                                <span className="inline-flex items-center gap-1 rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
                                  <AlertTriangle className="h-3 w-3" />
                                  Overdue
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 font-semibold text-cf-text group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                              {item.title}
                            </p>
                            <div className="mt-1 flex items-center gap-2 text-xs text-cf-muted">
                              <CatIcon className="h-3.5 w-3.5" />
                              <span>{item.category}</span>
                              {item.assigneeName && (
                                <span>· Assigned to {item.assigneeName}</span>
                              )}
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-4 text-xs text-cf-muted">
                          <p className="font-medium text-cf-text">
                            {item.buildingName || 'Campus'}
                          </p>
                          <p className="mt-0.5">
                            {item.hostelOrDepartment}
                            {item.roomNumber ? ` · Rm ${item.roomNumber}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <PriorityBadge priority={item.priority} />
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="px-4 py-4 text-xs text-cf-muted whitespace-nowrap">
                          {formatShortDate(item.updatedAt || item.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div
            className={`${
              viewMode === 'table' ? 'md:hidden ' : ''
            }grid grid-cols-1 divide-y divide-cf-border md:grid-cols-2 md:divide-y-0 md:gap-px md:bg-cf-border`}
          >
            {complaints.map((item) => {
              const CatIcon = CATEGORY_META[item.category]?.icon || ClipboardList;
              return (
                <Link
                  key={item.id}
                  to={`${detailBasePath}/${item.id}`}
                  className="group flex flex-col justify-between bg-cf-surface p-4 sm:p-5 hover:bg-cf-elevated/45 transition-colors min-w-0"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                          {item.ticketNumber}
                        </span>
                        <PriorityBadge priority={item.priority} />
                        {item.isOverdue && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                            <AlertTriangle className="h-3 w-3" />
                            Overdue
                          </span>
                        )}
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    <h3 className="mt-3 text-base font-semibold text-cf-text group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors line-clamp-2 break-words">
                      {item.title}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-cf-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <CatIcon className="h-3.5 w-3.5 shrink-0 text-orange-600 dark:text-orange-400" />
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Building2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {item.buildingName || 'Campus'}
                          {item.roomNumber ? ` · Rm ${item.roomNumber}` : ''}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-cf-border pt-3 text-xs text-cf-muted">
                    <span className="truncate min-w-0">
                      {item.assigneeName
                        ? `Technician: ${item.assigneeName}`
                        : `Reported ${formatShortDate(item.createdAt)}`}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      {typeof item.commentCount === 'number' && (
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {item.commentCount}
                        </span>
                      )}
                      {typeof item.attachmentCount === 'number' && (
                        <span className="inline-flex items-center gap-1">
                          <Paperclip className="h-3.5 w-3.5" />
                          {item.attachmentCount}
                        </span>
                      )}
                      <span>{formatShortDate(item.createdAt)}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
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
