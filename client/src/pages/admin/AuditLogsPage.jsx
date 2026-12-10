import { useCallback, useEffect, useState } from 'react';
import { History, Search } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { listAuditLogsRequest } from '../../services/analyticsService';
import { formatDateTime } from '../../utils/constants';

export function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    page: 1,
    limit: 25,
    entityType: '',
    search: '',
  });

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listAuditLogsRequest(filters);
      setLogs(response.items || []);
      setMeta(response.meta || { page: 1, limit: 25, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleSearch = (event) => {
    event.preventDefault();
    setFilters((prev) => ({ ...prev, page: 1, search: searchInput.trim() }));
  };

  return (
    <div className="cf-page-enter space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-cf-text">System Audit Logs</h1>
        <p className="mt-1 text-sm text-cf-muted">
          Immutable chronological ledger of authentication, assignment, and governance events.
        </p>
      </div>

      <div className="cf-card p-3.5 sm:p-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <form onSubmit={handleSearch} className="flex flex-1 flex-col min-[400px]:flex-row gap-2 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cf-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search actor name, email, or action..."
              className="cf-input pl-9"
            />
          </div>
          <button type="submit" className="cf-btn-secondary shrink-0 w-full min-[400px]:w-auto">
            Search
          </button>
        </form>

        <select
          value={filters.entityType}
          onChange={(e) => setFilters((p) => ({ ...p, page: 1, entityType: e.target.value }))}
          className="cf-select w-full sm:w-44"
          aria-label="Filter by entity type"
        >
          <option value="">All Entities</option>
          <option value="complaint">Complaints</option>
          <option value="user">Users</option>
          <option value="building">Buildings</option>
          <option value="auth">Authentication</option>
        </select>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="cf-card p-6 animate-pulse space-y-3">
          {[1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="h-12 rounded-xl bg-cf-elevated" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No audit events found"
          description="Try clearing search keywords or switching entity filters."
        />
      ) : (
        <div className="cf-card overflow-hidden">
          {/* Mobile card stack */}
          <div className="divide-y divide-cf-border md:hidden">
            {logs.map((entry) => (
              <div key={entry.id} className="p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-orange-600 dark:text-orange-400 break-all">
                    {entry.action}
                  </span>
                  <span className="rounded-md bg-cf-elevated px-2 py-0.5 text-[10px] font-semibold uppercase text-cf-muted shrink-0">
                    {entry.entityType}
                  </span>
                </div>
                <p className="text-cf-text font-medium">
                  {entry.actorName} ({entry.actorRole})
                </p>
                <p className="text-cf-muted">{formatDateTime(entry.createdAt)}</p>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-cf-border bg-cf-elevated/60 text-xs font-semibold uppercase tracking-wider text-cf-muted">
                <tr>
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-4 py-3.5">Actor</th>
                  <th className="px-4 py-3.5">Action</th>
                  <th className="px-4 py-3.5">Entity</th>
                  <th className="px-5 py-3.5">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cf-border text-xs">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-cf-elevated/40 transition-colors">
                    <td className="px-5 py-3.5 text-cf-muted whitespace-nowrap">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-cf-text">{entry.actorName}</p>
                      <p className="text-[11px] uppercase text-cf-muted">{entry.actorRole}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-md bg-orange-500/10 px-2 py-1 font-mono text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                        {entry.action}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 capitalize text-cf-text">{entry.entityType}</td>
                    <td className="px-5 py-3.5 max-w-xs">
                      <code className="block truncate rounded bg-cf-elevated px-2 py-1 font-mono text-[11px] text-cf-muted">
                        {JSON.stringify(entry.metadata || {})}
                      </code>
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
            onPageChange={(nextPage) => setFilters((p) => ({ ...p, page: nextPage }))}
          />
        </div>
      )}
    </div>
  );
}
