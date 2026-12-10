import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-cf-bg flex flex-col">
      <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-cf-text group min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm group-hover:bg-orange-500 transition-colors">
            <Wrench className="h-4 w-4" />
          </div>
          <span className="text-lg font-bold tracking-tight truncate">CampusFix</span>
        </Link>
        <ThemeToggle />
      </header>

      <div className="flex-1 flex flex-col justify-center px-3.5 pb-12 sm:px-6 lg:px-8">
        <div className="w-full sm:mx-auto sm:max-w-md cf-page-enter">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-cf-text sm:text-3xl">
              {title}
            </h1>
            {subtitle && <p className="mt-2 text-sm text-cf-muted">{subtitle}</p>}
          </div>

          <div className="mt-6 sm:mt-7 cf-card p-5 sm:px-8 sm:py-7 shadow-cf-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
