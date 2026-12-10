import { useCallback, useEffect, useState } from 'react';
import { Loader2, Search, Shield, Users } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { listUsersRequest, updateUserRoleRequest } from '../../services/userService';

export function UsersManagementPage() {
  const { user: currentUser } = useAuth();
  const { addToast } = useToast();

  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ page: 1, limit: 20, role: '', search: '' });
  const [updatingId, setUpdatingId] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listUsersRequest(filters);
      setUsers(response.items || []);
      setMeta(response.meta || { page: 1, limit: 20, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load users');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleSearch = (event) => {
    event.preventDefault();
    setFilters((prev) => ({ ...prev, page: 1, search: searchInput.trim() }));
  };

  const handleRoleChange = async (targetUser, newRole) => {
    setUpdatingId(targetUser.id);
    try {
      await updateUserRoleRequest(targetUser.id, {
        role: newRole,
        isActive: targetUser.isActive,
        staffSpecialization: targetUser.staffSpecialization,
      });
      addToast({
        type: 'success',
        title: 'Role updated',
        message: `${targetUser.fullName} is now ${newRole}.`,
      });
      await loadUsers();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Role update failed',
        message: err.response?.data?.message || 'Unable to update role',
      });
    } finally {
      setUpdatingId('');
    }
  };

  const handleToggleStatus = async (targetUser) => {
    setUpdatingId(targetUser.id);
    try {
      await updateUserRoleRequest(targetUser.id, {
        role: targetUser.role,
        isActive: !targetUser.isActive,
        staffSpecialization: targetUser.staffSpecialization,
      });
      addToast({
        type: 'success',
        title: targetUser.isActive ? 'User deactivated' : 'User activated',
        message: `${targetUser.fullName} account status updated.`,
      });
      await loadUsers();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Status update failed',
        message: err.response?.data?.message || 'Unable to update account status',
      });
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="cf-page-enter space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-cf-text">User Directory</h1>
        <p className="mt-1 text-sm text-cf-muted">
          Manage campus student, maintenance staff, and administrator roles and access.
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
              placeholder="Search name, email, or student ID..."
              className="cf-input pl-9"
            />
          </div>
          <button type="submit" className="cf-btn-secondary shrink-0 w-full min-[400px]:w-auto">
            Search
          </button>
        </form>

        <select
          value={filters.role}
          onChange={(e) => setFilters((p) => ({ ...p, page: 1, role: e.target.value }))}
          className="cf-select w-full sm:w-44"
          aria-label="Filter by role"
        >
          <option value="">All Roles</option>
          <option value="student">Students</option>
          <option value="staff">Maintenance Staff</option>
          <option value="admin">Administrators</option>
        </select>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="cf-card p-6 animate-pulse space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-12 rounded-xl bg-cf-elevated" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="Try clearing your search or selecting another role filter."
        />
      ) : (
        <div className="cf-card overflow-hidden">
          {/* Mobile card list */}
          <div className="divide-y divide-cf-border md:hidden">
            {users.map((u) => {
              const isSelf = String(u.id) === String(currentUser?.id);
              const busy = updatingId === u.id;
              return (
                <div key={u.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-cf-text truncate">
                        {u.fullName}
                        {isSelf && (
                          <span className="ml-2 rounded bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-orange-600 dark:text-orange-400">
                            You
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-cf-muted truncate">{u.email}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        u.isActive
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="flex flex-col min-[360px]:flex-row items-stretch min-[360px]:items-center gap-2">
                    <select
                      disabled={isSelf || busy}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value)}
                      className="cf-select flex-1 capitalize text-xs"
                    >
                      <option value="student">Student</option>
                      <option value="staff">Staff</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="button"
                      disabled={isSelf || busy}
                      onClick={() => handleToggleStatus(u)}
                      className="cf-btn-secondary py-1.5 text-xs"
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-cf-border bg-cf-elevated/60 text-xs font-semibold uppercase tracking-wider text-cf-muted">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Affiliation</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cf-border">
                {users.map((u) => {
                  const isSelf = String(u.id) === String(currentUser?.id);
                  const busy = updatingId === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-cf-elevated/40 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-xs font-bold text-orange-600 dark:text-orange-400">
                            {u.fullName?.charAt(0)?.toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="font-semibold text-cf-text">
                              {u.fullName}
                              {isSelf && (
                                <span className="ml-2 inline-flex items-center gap-1 rounded bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-orange-600 dark:text-orange-400">
                                  <Shield className="h-2.5 w-2.5" />
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-cf-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-cf-muted">
                        {u.staffSpecialization || u.hostel || u.department || u.studentId || '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          disabled={isSelf || busy}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u, e.target.value)}
                          className="cf-select py-1.5 text-xs capitalize"
                        >
                          <option value="student">Student</option>
                          <option value="staff">Staff</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.isActive
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={isSelf || busy}
                          onClick={() => handleToggleStatus(u)}
                          className="cf-btn-secondary py-1.5 px-3 text-xs"
                        >
                          {busy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : u.isActive ? (
                            'Deactivate'
                          ) : (
                            'Activate'
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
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
