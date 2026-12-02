import { Link } from 'react-router-dom';
import {
  Wrench,
  ShieldCheck,
  ClipboardCheck,
  Clock,
  Building2,
  ArrowRight,
} from 'lucide-react';
import { useAuth, getDashboardPathForRole } from '../hooks/useAuth';

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  const capabilities = [
    {
      icon: ClipboardCheck,
      title: 'Structured Issue Intake',
      description:
        'Students report electrical, plumbing, Wi-Fi, furniture, and civil issues mapped directly to campus buildings and rooms.',
    },
    {
      icon: Wrench,
      title: 'Assigned Maintenance Dispatch',
      description:
        'Administrators route tickets to specialized maintenance staff with priority levels, due dates, and clear work status tracking.',
    },
    {
      icon: Clock,
      title: 'Transparent Lifecycle Tracking',
      description:
        'Every complaint tracks transitions from submission through resolution and closure with complete audit history.',
    },
    {
      icon: ShieldCheck,
      title: 'Role-Based Campus Governance',
      description:
        'Dedicated portals for students, technicians, and facility administrators backed by strict server-side authorization.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Wrench className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">CampusFix</span>
          </Link>

          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <Link
                to={getDashboardPathForRole(user.role)}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
                >
                  Student Registration
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                <Building2 className="h-3.5 w-3.5" />
                <span>University Facilities & Maintenance Operations</span>
              </div>
              <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                Centralized campus maintenance and issue resolution.
              </h1>
              <p className="mt-4 text-base text-slate-600 sm:text-lg leading-relaxed">
                CampusFix connects students, maintenance teams, and facility administrators in one
                operational workspace for hostels, academic blocks, classrooms, and laboratories.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to={isAuthenticated && user ? getDashboardPathForRole(user.role) : '/login'}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                >
                  <span>{isAuthenticated ? 'Go to Workspace' : 'Sign in to Portal'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/register"
                    className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Create Student Account
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-slate-900">Operational Capabilities</h2>
            <p className="mt-1 text-sm text-slate-600">
              Built for accountable service delivery across every campus building.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {capabilities.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>CampusFix Facility Management Platform</span>
          <span>Student, Maintenance Staff &amp; Administration Portal</span>
        </div>
      </footer>
    </div>
  );
}
