import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Save, Wrench } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../hooks/useToast';
import { getStaffWorkloadRequest, updateUserRoleRequest } from '../../services/userService';

export function StaffManagementPage() {
  const { addToast } = useToast();

  const [staff, setStaff] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState('');

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await getStaffWorkloadRequest();
      setStaff(list || []);
      const initialDrafts = {};
      (list || []).forEach((member) => {
        initialDrafts[member.id] = member.staffSpecialization || '';
      });
      setDrafts(initialDrafts);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load maintenance staff');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleSaveSpecialization = async (member) => {
    setSavingId(member.id);
    try {
      await updateUserRoleRequest(member.id, {
        role: 'staff',
        isActive: member.isActive,
        staffSpecialization: drafts[member.id]?.trim() || null,
      });
      addToast({
        type: 'success',
        title: 'Specialization updated',
        message: `${member.fullName} trade specialization saved.`,
      });
      await loadStaff();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Save failed',
        message: err.response?.data?.message || 'Unable to update staff specialization',
      });
    } finally {
      setSavingId('');
    }
  };

  return (
    <div className="cf-page-enter space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-cf-text">
          Staff Workload &amp; Trades
        </h1>
        <p className="mt-1 text-sm text-cf-muted">
          Track live technician task loads and maintain trade specializations for faster triage.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="cf-card h-44 p-5 animate-pulse" />
          ))}
        </div>
      ) : staff.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No maintenance staff configured"
          description="Promote users to the staff role in User Management to assign tickets."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {staff.map((member) => {
            const busy = savingId === member.id;
            const changed = (drafts[member.id] ?? '') !== (member.staffSpecialization ?? '');
            const total = (member.activeTasks || 0) + (member.completedTasks || 0);
            const activePct = total > 0 ? Math.round(((member.activeTasks || 0) / total) * 100) : 0;

            return (
              <div key={member.id} className="cf-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-base font-bold text-orange-600 dark:text-orange-400">
                      {member.fullName?.charAt(0)?.toUpperCase() || 'S'}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-cf-text">
                        {member.fullName}
                      </h3>
                      <p className="truncate text-xs text-cf-muted">{member.email}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      member.isActive
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {member.isActive ? 'Available' : 'Inactive'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl bg-cf-elevated/60 p-3 text-center">
                  <div>
                    <p className="text-lg font-bold text-orange-600 dark:text-orange-400">
                      {member.activeTasks ?? 0}
                    </p>
                    <p className="text-[11px] font-medium text-cf-muted">Active Tasks</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                      {member.completedTasks ?? 0}
                    </p>
                    <p className="text-[11px] font-medium text-cf-muted">Completed</p>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-cf-muted mb-1">
                    <span>Current utilization share</span>
                    <span>{activePct}% active</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-cf-elevated">
                    <div
                      className="h-full rounded-full bg-orange-600 transition-all"
                      style={{ width: `${activePct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-end gap-2 border-t border-cf-border pt-3">
                  <div className="flex-1 min-w-0">
                    <label className="block text-xs font-medium text-cf-muted">
                      Trade specialization
                    </label>
                    <input
                      type="text"
                      value={drafts[member.id] ?? ''}
                      onChange={(e) =>
                        setDrafts((p) => ({ ...p, [member.id]: e.target.value }))
                      }
                      placeholder="e.g., Electrical & HVAC, Plumbing"
                      className="cf-input mt-1 py-2 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={busy || !changed}
                    onClick={() => handleSaveSpecialization(member)}
                    className="cf-btn-primary py-2 px-3 text-xs shrink-0 w-full min-[380px]:w-auto"
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : changed ? (
                      <Save className="h-3.5 w-3.5" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    <span>{changed ? 'Save' : 'Saved'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
