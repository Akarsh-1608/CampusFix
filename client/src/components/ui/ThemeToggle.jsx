import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

export function ThemeToggle({ variant = 'icon' }) {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useTheme();

  if (variant === 'segmented') {
    const options = [
      { id: 'light', label: 'Light', icon: Sun },
      { id: 'dark', label: 'Dark', icon: Moon },
      { id: 'system', label: 'Auto', icon: Monitor },
    ];
    return (
      <div
        role="group"
        aria-label="Theme preference"
        className="inline-flex items-center rounded-xl border border-cf-border bg-cf-elevated p-0.5"
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = theme === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              title={`${opt.label} theme`}
              aria-pressed={active}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-all ${
                active
                  ? 'bg-cf-surface text-cf-text shadow-cf-sm'
                  : 'text-cf-muted hover:text-cf-text'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-orange-500' : ''}`} />
              <span className="hidden sm:inline">{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-cf-border bg-cf-surface text-cf-text hover:bg-cf-elevated active:scale-95 transition-all"
    >
      {resolvedTheme === 'dark' ? (
        <Sun className="h-4 w-4 text-orange-400" />
      ) : (
        <Moon className="h-4 w-4 text-cf-text" />
      )}
    </button>
  );
}
