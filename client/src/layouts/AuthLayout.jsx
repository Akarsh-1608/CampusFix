import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-cf-bg flex flex-col">
      <header className="flex items-center justify-between px-4 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-cf-text group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm group-hover:bg-orange-500 transition-colors">
            <Wrench className="h-4.5 w-4.5" />
          </div>
          <span className="text-lg font-bold tracking-tight">CampusFix</span>
        </Link>
        <ThemeToggle />
      </header>

      <div className="flex-1 flex flex-col justify-center px-4 pb-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md cf-page-enter">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-cf-text sm:text-3xl">
              {title}
            </h1>
            {subtitle && <p className="mt-2 text-sm text-cf-muted">{subtitle}</p>}
          </div>

          <div className="mt-7 cf-card px-6 py-7 sm:px-8 shadow-cf-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
