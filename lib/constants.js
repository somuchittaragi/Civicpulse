export const CATEGORY_DEPT = {
  'Pothole': 'Roads & Infrastructure',
  'Streetlight': 'Electrical & Lighting',
  'Garbage': 'Sanitation & Waste',
  'Water Leak': 'Water & Drainage',
  'Other': 'General Civic Services',
};

export const CATEGORY_EMOJI = {
  'Pothole': '🕳️',
  'Streetlight': '💡',
  'Garbage': '🗑️',
  'Water Leak': '💧',
  'Other': '🏙️',
};

export const DEPARTMENTS = Object.values(CATEGORY_DEPT).filter(
  (v, i, arr) => arr.indexOf(v) === i
);

export const SLA_HOURS = 24; // a complaint must be Accepted within this window or it escalates

export const STATUS_LABEL = {
  Submitted: 'Submitted',
  Escalated: 'Escalated',
  Accepted: 'Accepted',
  InProgress: 'In Progress',
  Completed: 'Completed',
};

export const STATUS_COLOR = {
  Submitted: { bg: '#FBF0D6', fg: '#8A6200' },
  Escalated: { bg: '#FBE6E6', fg: '#D64545' },
  Accepted: { bg: '#E7EEFB', fg: '#2A4A9C' },
  InProgress: { bg: '#FBF0D6', fg: '#8A6200' },
  Completed: { bg: '#E5F4E8', fg: '#2F9E44' },
};
