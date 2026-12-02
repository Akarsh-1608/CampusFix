const STATUS_CLASSES = {
  Submitted: 'bg-slate-100 text-slate-700 border-slate-200',
  Acknowledged: 'bg-sky-50 text-sky-700 border-sky-200',
  Assigned: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-600 border-slate-200',
  Reopened: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PRIORITY_CLASSES = {
  Low: 'bg-slate-100 text-slate-700',
  Medium: 'bg-blue-50 text-blue-700',
  High: 'bg-amber-50 text-amber-700',
  Urgent: 'bg-red-50 text-red-700',
};

export function StatusBadge({ status }) {
  const classes = STATUS_CLASSES[status] || STATUS_CLASSES.Submitted;
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${classes}`}>
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const classes = PRIORITY_CLASSES[priority] || PRIORITY_CLASSES.Medium;
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${classes}`}>
      {priority}
    </span>
  );
}
