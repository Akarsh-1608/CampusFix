const STATUS_CLASSES = {
  Submitted:
    'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/20',
  Acknowledged:
    'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
  Assigned:
    'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20',
  'In Progress':
    'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
  Resolved:
    'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  Closed:
    'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20',
  Reopened:
    'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/20',
};

const STATUS_DOTS = {
  Submitted: 'bg-zinc-400',
  Acknowledged: 'bg-blue-500',
  Assigned: 'bg-orange-500',
  'In Progress': 'bg-amber-500',
  Resolved: 'bg-emerald-500',
  Closed: 'bg-zinc-500',
  Reopened: 'bg-red-500',
};

const PRIORITY_CLASSES = {
  Low: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
  Medium: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  High: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  Urgent: 'bg-red-500/10 text-red-700 dark:text-red-300',
};

export function StatusBadge({ status }) {
  const classes = STATUS_CLASSES[status] || STATUS_CLASSES.Submitted;
  const dot = STATUS_DOTS[status] || STATUS_DOTS.Submitted;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const classes = PRIORITY_CLASSES[priority] || PRIORITY_CLASSES.Medium;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${classes}`}
    >
      {priority}
    </span>
  );
}
