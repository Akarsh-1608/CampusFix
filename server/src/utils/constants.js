export const ROLES = Object.freeze({
  STUDENT: 'student',
  STAFF: 'staff',
  ADMIN: 'admin',
});

export const ROLE_VALUES = Object.freeze(Object.values(ROLES));

export const COMPLAINT_CATEGORIES = Object.freeze([
  'Electrical',
  'Plumbing',
  'Wi-Fi and networking',
  'Cleaning',
  'Furniture',
  'Civil maintenance',
  'Other',
]);

export const COMPLAINT_PRIORITIES = Object.freeze(['Low', 'Medium', 'High', 'Urgent']);

export const COMPLAINT_STATUSES = Object.freeze({
  SUBMITTED: 'Submitted',
  ACKNOWLEDGED: 'Acknowledged',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REOPENED: 'Reopened',
});

export const VALID_STATUS_TRANSITIONS = Object.freeze({
  [COMPLAINT_STATUSES.SUBMITTED]: [
    COMPLAINT_STATUSES.ACKNOWLEDGED,
    COMPLAINT_STATUSES.ASSIGNED,
    COMPLAINT_STATUSES.CLOSED,
  ],
  [COMPLAINT_STATUSES.ACKNOWLEDGED]: [
    COMPLAINT_STATUSES.ASSIGNED,
    COMPLAINT_STATUSES.IN_PROGRESS,
    COMPLAINT_STATUSES.CLOSED,
  ],
  [COMPLAINT_STATUSES.ASSIGNED]: [
    COMPLAINT_STATUSES.IN_PROGRESS,
    COMPLAINT_STATUSES.ACKNOWLEDGED,
    COMPLAINT_STATUSES.RESOLVED,
  ],
  [COMPLAINT_STATUSES.IN_PROGRESS]: [
    COMPLAINT_STATUSES.RESOLVED,
    COMPLAINT_STATUSES.ASSIGNED,
  ],
  [COMPLAINT_STATUSES.RESOLVED]: [
    COMPLAINT_STATUSES.CLOSED,
    COMPLAINT_STATUSES.REOPENED,
  ],
  [COMPLAINT_STATUSES.CLOSED]: [
    COMPLAINT_STATUSES.REOPENED,
  ],
  [COMPLAINT_STATUSES.REOPENED]: [
    COMPLAINT_STATUSES.ACKNOWLEDGED,
    COMPLAINT_STATUSES.ASSIGNED,
    COMPLAINT_STATUSES.IN_PROGRESS,
  ],
});

export const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const BUILDING_TYPES = Object.freeze([
  'hostel',
  'academic',
  'laboratory',
  'administrative',
  'recreational',
  'other',
]);
