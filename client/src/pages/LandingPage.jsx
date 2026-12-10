import { Link } from 'react-router-dom';
import {
  Wrench,
  ShieldCheck,
  ClipboardCheck,
  Clock,
  Building2,
  ArrowRight,
  Zap,
  Droplets,
  Wifi,
  Sparkles,
  Armchair,
  Hammer,
  CheckCircle2,
} from 'lucide-react';
import { useAuth, getDashboardPathForRole } from '../hooks/useAuth';
import { ThemeToggle } from '../components/ui/ThemeToggle';

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  const capabilities = [
    {
      icon: ClipboardCheck,
      title: 'Structured Issue Intake',
      description:
        'Report electrical, plumbing, Wi-Fi, furniture, and civil problems mapped to exact campus buildings, floors, and rooms.',
    },
    {
      icon: Wrench,
      title: 'Targeted Technician Dispatch',
      description:
        'Route tickets directly to specialized maintenance staff with clear SLA priorities, assignment responses, and completion photos.',
    },
    {
      icon: Clock,
      title: 'Real-Time Status Timeline',
      description:
        'Follow every complaint from submission through acknowledgment, active repair, resolution, and verification.',
    },
    {
      icon: ShieldCheck,
      title: 'Role-Based Campus Governance',
      description:
        'Dedicated portals for students, technicians, and facility administrators with immutable audit trails.',
    },
  ];

  const categories = [
    { label: 'Electrical', icon: Zap },
    { label: 'Plumbing', icon: Droplets },
    { label: 'Wi-Fi & Network', icon: Wifi },
    { label: 'Cleaning', icon: Sparkles },
    { label: 'Furniture', icon: Armchair },
    { label: 'Civil Work', icon: Hammer },
  ];

  return (
    <div className="min-h-screen bg-cf-bg flex flex-col">
      <header className="sticky top-0 z-30 border-b border-cf-border bg-cf-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm">
              <Wrench className="h-4 w-4" />
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-cf-text">
              CampusFix
            </span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <ThemeToggle />
            {isAuthenticated && user ? (
              <Link
                to={getDashboardPathForRole(user.role)}
                className="cf-btn-primary px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm"
              >
                <span className="hidden min-[380px]:inline">Open Dashboard</span>
                <span className="min-[380px]:hidden">Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-cf-text hover:bg-cf-elevated transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="cf-btn-primary px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-cf-border bg-cf-surface">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 lg:py-20 lg:px-8">
            <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 min-w-0">
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
                  <Building2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Campus Facilities &amp; Maintenance Operations</span>
                </div>
                <h1 className="mt-5 text-2xl min-[380px]:text-3xl font-bold tracking-tight text-cf-text sm:text-5xl leading-[1.15]">
                  Report campus issues in seconds. Track every fix live.
                </h1>
                <p className="mt-4 text-sm min-[380px]:text-base text-cf-muted sm:text-lg leading-relaxed max-w-2xl">
                  CampusFix unifies hostel residents, academic departments, maintenance technicians,
                  and facility administrators in one fast, accountable issue-resolution platform.
                </p>
                <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                  <Link
                    to={isAuthenticated && user ? getDashboardPathForRole(user.role) : '/login'}
                    className="cf-btn-primary px-5 py-3 text-sm w-full sm:w-auto justify-center"
                  >
                    <span>{isAuthenticated ? 'Go to Workspace' : 'Sign in to Portal'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  {!isAuthenticated && (
                    <Link
                      to="/register"
                      className="cf-btn-secondary px-5 py-3 text-sm w-full sm:w-auto justify-center"
                    >
                      Create Student Account
                    </Link>
                  )}
                </div>
              </div>

              {/* Clean Operational Preview Card */}
              <div className="lg:col-span-5 min-w-0">
                <div className="cf-card p-4 sm:p-5 shadow-cf-md space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cf-border pb-3">
                    <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-cf-muted">
                      Supported Maintenance Domains
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Live Tracking</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
                    {categories.map((cat) => {
                      const Icon = cat.icon;
                      return (
                        <div
                          key={cat.label}
                          className="flex items-center gap-2.5 rounded-xl border border-cf-border bg-cf-bg px-3 py-2.5 min-w-0"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                            <Icon className="h-4 w-4" />
                          </div>
                          <span className="text-xs font-semibold text-cf-text truncate">
                            {cat.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-xl bg-cf-elevated px-3.5 py-2.5 text-xs text-cf-muted flex flex-wrap items-center justify-between gap-1.5">
                    <span>Workflow</span>
                    <span className="font-medium text-cf-text">
                      Submit → Assign → Fix → Verify
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-xl font-bold tracking-tight text-cf-text">
              Built for real campus operations
            </h2>
            <p className="mt-1 text-sm text-cf-muted">
              Fast intake for students, clear dispatch for technicians, and SLA visibility for
              administrators.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {capabilities.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="cf-card-interactive p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-cf-text">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-cf-muted leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-cf-border bg-cf-surface">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-2 px-4 py-6 text-xs text-cf-muted sm:px-6 lg:px-8">
          <span className="font-medium text-cf-text">CampusFix Facility Management Platform</span>
          <span>Student, Maintenance Staff &amp; Administration Portal</span>
        </div>
      </footer>
    </div>
  );
}
