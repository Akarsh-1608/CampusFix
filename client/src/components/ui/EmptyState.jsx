export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-cf-border-strong bg-cf-surface px-6 py-12 text-center">
      {Icon && (
        <div className="rounded-2xl bg-cf-elevated p-3.5 text-cf-muted">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="mt-4 text-sm font-semibold text-cf-text">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-cf-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
