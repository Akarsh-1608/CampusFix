import { useState } from 'react';
import { Loader2, Mail, Save, Shield, User as UserIcon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { formatDateTime } from '../utils/constants';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { addToast } = useToast();

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    department: user?.department || '',
    hostel: user?.hostel || '',
    studentId: user?.studentId || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.fullName.trim().length < 2) {
      addToast({
        type: 'error',
        title: 'Invalid name',
        message: 'Full name must be at least 2 characters.',
      });
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim() || null,
        department: form.department.trim() || null,
        hostel: form.hostel.trim() || null,
        studentId: form.studentId.trim() || null,
      });
      addToast({
        type: 'success',
        title: 'Profile updated',
        message: 'Your account details have been saved.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Save failed',
        message: err.response?.data?.message || 'Unable to update profile',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cf-page-enter mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-cf-text">Account Profile</h1>
        <p className="mt-1 text-sm text-cf-muted">
          Manage your contact details and default hostel or department location.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <div className="cf-card p-6 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-600 text-2xl font-bold text-white shadow-sm">
              {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div>
              <h2 className="text-base font-semibold text-cf-text">{user?.fullName}</h2>
              <p className="mt-0.5 text-xs text-cf-muted break-all">{user?.email}</p>
              <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold capitalize text-orange-600 dark:text-orange-400">
                <Shield className="h-3 w-3" />
                {user?.role}
              </span>
            </div>

            <div className="border-t border-cf-border pt-4 text-left text-xs space-y-2">
              {user?.studentId && (
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-cf-muted">Student ID</span>
                  <span className="font-mono font-medium text-cf-text">{user.studentId}</span>
                </div>
              )}
              {user?.staffSpecialization && (
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-cf-muted">Trade</span>
                  <span className="font-medium text-cf-text text-right">
                    {user.staffSpecialization}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-cf-muted">Member since</span>
                <span className="font-medium text-cf-text text-right">
                  {formatDateTime(user?.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </aside>

        <div className="lg:col-span-8">
          <form onSubmit={handleSubmit} className="cf-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-cf-border pb-4">
              <UserIcon className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              <h3 className="text-base font-semibold text-cf-text">Personal Information</h3>
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-sm font-medium text-cf-text">
                Email address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cf-muted" />
                <input
                  id="profile-email"
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="cf-input pl-9 opacity-70"
                />
              </div>
              <p className="mt-1 text-xs text-cf-muted">
                Campus email addresses cannot be edited directly.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-name" className="block text-sm font-medium text-cf-text">
                  Full name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="cf-input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="profile-phone" className="block text-sm font-medium text-cf-text">
                  Phone number
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                  className="cf-input mt-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-department"
                  className="block text-sm font-medium text-cf-text"
                >
                  Department
                </label>
                <input
                  id="profile-department"
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                  placeholder="e.g., Computer Science"
                  className="cf-input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="profile-hostel" className="block text-sm font-medium text-cf-text">
                  Hostel
                </label>
                <input
                  id="profile-hostel"
                  type="text"
                  value={form.hostel}
                  onChange={(e) => setForm((p) => ({ ...p, hostel: e.target.value }))}
                  placeholder="e.g., Aryabhatta Hostel"
                  className="cf-input mt-1.5"
                />
              </div>
            </div>

            {user?.role === 'student' && (
              <div>
                <label htmlFor="profile-studentId" className="block text-sm font-medium text-cf-text">
                  Student ID
                </label>
                <input
                  id="profile-studentId"
                  type="text"
                  value={form.studentId}
                  onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
                  placeholder="e.g., CF-2026-1042"
                  className="cf-input mt-1.5"
                />
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={saving} className="cf-btn-primary">
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving changes...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save Profile</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
