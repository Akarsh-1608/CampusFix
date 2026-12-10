import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { getDashboardPathForRole, useAuth } from '../hooks/useAuth';

export function PhaseModulePage({ title, description, phaseLabel }) {
  const { user } = useAuth();

  return (
    <div className="cf-page-enter space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-cf-text">{title}</h1>
        <p className="mt-1 text-sm text-cf-muted">{description}</p>
      </div>

      <EmptyState
        icon={Layers}
        title={`${title} — Ready for ${phaseLabel}`}
        description="Authentication, role-based access control, and database schema migrations for this module are configured. This workflow view will be activated in the next development phase."
        action={
          <Link to={getDashboardPathForRole(user?.role)} className="cf-btn-primary">
            Back to Dashboard
          </Link>
        }
      />
    </div>
  );
}
