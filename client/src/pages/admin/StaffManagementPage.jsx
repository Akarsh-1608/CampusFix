import { useCallback, useEffect, useState } from 'react';
import { Wrench } from 'lucide-react';
import { getStaffWorkloadRequest, updateUserRoleRequest } from '../../services/userService';
import { useToast } from '../../hooks/useToast';
import { EmptyState } from '../../components/ui/EmptyState';
import { COMPLAINT_CATEGORIES } from '../../utils/constants';

export function StaffManagementPage() {
  const toast = useToast();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getStaffWorkloadRequest();
      setStaff(list);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load maintenance staff.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  async function handleSpecializationChange(member, specialization) {
    try {
      await updateUserRoleRequest(member.id, {
        role: 'staff',
        staffSpecialization: specialization || null,
      });
      toast.success(`Updated specialization for ${member.fullName}.`);
      await loadStaff();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update specialization.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Maintenance Staff Directory
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          View technician specializations and live active task workload across campus.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : staff.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No maintenance staff accounts"
          description="Promote a user to the 'staff' role from User & Role Management to assign maintenance tickets."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {staff.map((member) => (
            <div
              key={member.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{member.fullName}</h2>
                  <p className="text-xs text-slate-500">{member.email}</p>
                  {member.phone && <p className="text-xs text-slate-500 mt-0.5">{member.phone}</p>}
                </div>
                <span
                  className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${
                    member.isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {member.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500">
                  Trade Specialization
                </label>
                <select
                  value={member.staffSpecialization || ''}
                  onChange={(e) => handleSpecializationChange(member, e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
                >
                  <option value="">General Maintenance</option>
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-center">
                <div className="rounded-lg bg-amber-50/70 p-2.5">
                  <p className="text-lg font-semibold text-amber-800">{member.activeTasks}</p>
                  <p className="text-[11px] font-medium text-amber-700">Active Tasks</p>
                </div>
                <div className="rounded-lg bg-emerald-50/70 p-2.5">
                  <p className="text-lg font-semibold text-emerald-800">{member.completedTasks}</p>
                  <p className="text-[11px] font-medium text-emerald-700">Completed</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
