import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ page, totalPages, total, limit, onPageChange }) {
  if (!total || total <= limit) {
    return null;
  }

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-cf-border bg-cf-surface px-4 sm:px-5 py-3.5 text-sm">
      <p className="text-xs sm:text-sm text-cf-muted text-center sm:text-left">
        Showing <span className="font-semibold text-cf-text">{start}</span> to{' '}
        <span className="font-semibold text-cf-text">{end}</span> of{' '}
        <span className="font-semibold text-cf-text">{total}</span> results
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 rounded-xl border border-cf-border-strong bg-cf-surface px-3 py-1.5 text-xs font-medium text-cf-text hover:bg-cf-elevated disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Previous</span>
        </button>
        <span className="px-2 text-xs font-medium text-cf-muted">
          Page <span className="text-cf-text">{page}</span> of {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 rounded-xl border border-cf-border-strong bg-cf-surface px-3 py-1.5 text-xs font-medium text-cf-text hover:bg-cf-elevated disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
