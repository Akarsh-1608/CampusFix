import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { getDashboardPathForRole, useAuth } from '../hooks/useAuth';

export function PhaseModulePage({ title, description, phaseLabel }) {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>

      <EmptyState
        icon={Layers}
        title={`${title} — Ready for ${phaseLabel}`}
        description="Authentication, role-based access control, and database schema migrations for this module are configured. This workflow view will be activated in the next development phase."
        action={
          <Link
            to={getDashboardPathForRole(user?.role)}
            className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Back to Dashboard
          </Link>
        }
      />
    </div>
  );
}
