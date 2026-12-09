import {
  Armchair,
  Droplets,
  Hammer,
  MoreHorizontal,
  Sparkles,
  Wifi,
  Zap,
} from 'lucide-react';

export const COMPLAINT_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Wi-Fi and networking',
  'Cleaning',
  'Furniture',
  'Civil maintenance',
  'Other',
];

export const CATEGORY_META = {
  Electrical: {
    icon: Zap,
    hint: 'Switches, fans, lights, sockets',
  },
  Plumbing: {
    icon: Droplets,
    hint: 'Leaks, taps, drains, water supply',
  },
  'Wi-Fi and networking': {
    icon: Wifi,
    hint: 'Access points, LAN ports, outage',
  },
  Cleaning: {
    icon: Sparkles,
    hint: 'Sanitation, spills, waste pickup',
  },
  Furniture: {
    icon: Armchair,
    hint: 'Desks, chairs, beds, lockers',
  },
  'Civil maintenance': {
    icon: Hammer,
    hint: 'Doors, windows, masonry, paint',
  },
  Other: {
    icon: MoreHorizontal,
    hint: 'Any other campus facility issue',
  },
};

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const PRIORITY_META = {
  Low: { sla: '5d SLA', desc: 'Minor inconvenience' },
  Medium: { sla: '3d SLA', desc: 'Standard repair' },
  High: { sla: '24h SLA', desc: 'Disrupts daily use' },
  Urgent: { sla: '12h SLA', desc: 'Safety or critical outage' },
};

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Acknowledged',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Reopened',
];

export const BUILDING_TYPES = [
  'hostel',
  'academic',
  'laboratory',
  'administrative',
  'recreational',
  'other',
];

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}
