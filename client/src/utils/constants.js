export const COMPLAINT_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Wi-Fi and networking',
  'Cleaning',
  'Furniture',
  'Civil maintenance',
  'Other',
];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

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
