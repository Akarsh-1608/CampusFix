import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Bell,
  UserCircle,
  Users,
  Building2,
  BarChart3,
  ShieldCheck,
  Wrench,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { useToast } from '../hooks/useToast';
import { ThemeToggle } from '../components/ui/ThemeToggle';

const ROLE_NAVIGATION = {
  student: [
    { label: 'Dashboard', to: '/student', icon: LayoutDashboard, end: true },
    { label: 'Report Issue', to: '/student/complaints/new', icon: PlusCircle },
    { label: 'My Complaints', to: '/student/complaints', icon: ClipboardList },
    { label: 'Notifications', to: '/student/notifications', icon: Bell },
    { label: 'Profile', to: '/student/profile', icon: UserCircle },
  ],
  staff: [
    { label: 'Dashboard', to: '/staff', icon: LayoutDashboard, end: true },
    { label: 'Assigned Tasks', to: '/staff/complaints', icon: ClipboardList },
    { label: 'Notifications', to: '/staff/notifications', icon: Bell },
    { label: 'Profile', to: '/staff/profile', icon: UserCircle },
  ],
  admin: [
    { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'All Complaints', to: '/admin/complaints', icon: ClipboardList },
    { label: 'Users & Roles', to: '/admin/users', icon: Users },
    { label: 'Maintenance Staff', to: '/admin/staff', icon: Wrench },
    { label: 'Buildings', to: '/admin/buildings', icon: Building2 },
    { label: 'Notifications', to: '/admin/notifications', icon: Bell },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Audit Logs', to: '/admin/audit-logs', icon: ShieldCheck },
  ],
};

const MOBILE_BOTTOM_NAV = {
  student: [
    { label: 'Home', to: '/student', icon: LayoutDashboard, end: true },
    { label: 'Issues', to: '/student/complaints', icon: ClipboardList },
    { label: 'Report', to: '/student/complaints/new', icon: PlusCircle, highlight: true },
    { label: 'Alerts', to: '/student/notifications', icon: Bell },
  ],
  staff: [
    { label: 'Home', to: '/staff', icon: LayoutDashboard, end: true },
    { label: 'Tasks', to: '/staff/complaints', icon: ClipboardList },
    { label: 'Alerts', to: '/staff/notifications', icon: Bell },
    { label: 'Profile', to: '/staff/profile', icon: UserCircle },
  ],
  admin: [
    { label: 'Home', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Tickets', to: '/admin/complaints', icon: ClipboardList },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Alerts', to: '/admin/notifications', icon: Bell },
  ],
};

const ROLE_LABELS = {
  student: 'Student Portal',
  staff: 'Maintenance Desk',
  admin: 'Admin Console',
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { unreadCount, isConnected } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const navItems = ROLE_NAVIGATION[user?.role] || ROLE_NAVIGATION.student;
  const bottomItems = MOBILE_BOTTOM_NAV[user?.role] || MOBILE_BOTTOM_NAV.student;

  async function handleLogout() {
    await logout();
    toast.info('You have been signed out.');
    navigate('/login');
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-cf-surface border-r border-cf-border">
      <div className="flex h-16 items-center justify-between px-5 border-b border-cf-border">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm group-hover:bg-orange-500 transition-colors">
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-cf-text">CampusFix</span>
            <p className="text-[11px] font-medium text-cf-muted leading-none mt-0.5">
              {ROLE_LABELS[user?.role] || 'Workspace'}
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-cf-muted hover:bg-cf-elevated hover:text-cf-text"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400 font-semibold'
                    : 'text-cf-muted hover:bg-cf-elevated hover:text-cf-text'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-orange-500" />
                  )}
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.icon === Bell && unreadCount > 0 && (
                    <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-orange-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-cf-border p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-cf-muted">Appearance</span>
          <ThemeToggle variant="segmented" />
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-cf-elevated/70 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-sm font-bold text-orange-600 dark:text-orange-400">
            {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-cf-text">{user?.fullName}</p>
            <p className="truncate text-xs text-cf-muted">{user?.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="cf-btn-secondary w-full py-2 text-xs font-semibold"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cf-bg flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-50 w-72 max-w-[82vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 sm:gap-3 border-b border-cf-border bg-cf-surface/95 backdrop-blur px-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-cf-border bg-cf-surface p-2 text-cf-text hover:bg-cf-elevated shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="lg:hidden flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-600 text-white">
                <Wrench className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-sm font-semibold text-cf-text lg:hidden">
                CampusFix
              </span>
              <span className="hidden lg:inline-flex items-center gap-2 text-sm font-medium text-cf-muted capitalize">
                {ROLE_LABELS[user?.role] || `${user?.role} workspace`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <span
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-cf-border bg-cf-elevated px-2.5 py-1 text-xs font-medium text-cf-muted"
              title={isConnected ? 'Real-time updates connected' : 'Connecting real-time updates...'}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected ? 'bg-emerald-500' : 'bg-zinc-400'
                }`}
              />
              <span>{isConnected ? 'Live' : 'Offline'}</span>
            </span>

            {user?.role === 'student' && (
              <Link
                to="/student/complaints/new"
                className="hidden sm:inline-flex cf-btn-primary px-3.5 py-1.5 text-xs"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Report Issue</span>
              </Link>
            )}

            <ThemeToggle />

            <NavLink
              to={`/${user?.role || 'student'}/notifications`}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-cf-border bg-cf-surface text-cf-text hover:bg-cf-elevated transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>

            <span className="hidden md:inline-flex items-center rounded-full border border-orange-500/20 bg-orange-500/10 px-2.5 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400 capitalize">
              {user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 min-w-0 px-3.5 py-5 pb-24 sm:px-6 sm:py-6 lg:px-8 lg:pb-8 max-w-7xl w-full mx-auto cf-page-enter">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-cf-border bg-cf-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="grid grid-cols-4 h-16 px-2">
          {bottomItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition-colors ${
                    item.highlight
                      ? 'text-orange-600 dark:text-orange-400 font-semibold'
                      : isActive
                        ? 'text-orange-600 dark:text-orange-400 font-semibold'
                        : 'text-cf-muted hover:text-cf-text'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`relative flex items-center justify-center rounded-xl px-3 py-1 ${
                        item.highlight
                          ? 'bg-orange-600 text-white shadow-sm'
                          : isActive
                            ? 'bg-orange-500/10'
                            : ''
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.icon === Bell && unreadCount > 0 && (
                        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-orange-500" />
                      )}
                    </div>
                    <span className="truncate max-w-full">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
