// Shared status, role, and barrier category definitions matching backend enums 1:1.
// Always pair colors with clear text labels and icons (WCAG 2.2 AA).

export const ROLES = {
  PLATFORM_ADMIN: 'platform_admin',
  COLLEGE_MANAGEMENT: 'college_management',
  STUDENT: 'student',
  MAINTENANCE_STAFF: 'maintenance_staff',
};

export const ROLE_LABELS = {
  [ROLES.PLATFORM_ADMIN]: 'Platform Admin',
  [ROLES.COLLEGE_MANAGEMENT]: 'College Management',
  [ROLES.STUDENT]: 'Student / Reporter',
  [ROLES.MAINTENANCE_STAFF]: 'Maintenance Staff',
};

export const ROLE_HOME_ROUTES = {
  [ROLES.PLATFORM_ADMIN]: '/platform',
  [ROLES.COLLEGE_MANAGEMENT]: '/college',
  [ROLES.STUDENT]: '/student',
  [ROLES.MAINTENANCE_STAFF]: '/maintenance',
};

// Matches backend `VERIFICATION_STATUSES` exactly
export const REPORT_STATUS_META = {
  submitted: {
    label: 'Submitted',
    tone: 'warning',
    icon: 'clock',
    markerColor: '#92400e',
  },
  ai_analysis_pending: {
    label: 'AI Analysis Pending',
    tone: 'ai',
    icon: 'sparkles',
    markerColor: '#5b43b5',
  },
  ai_analysis_completed: {
    label: 'AI Draft Ready',
    tone: 'ai',
    icon: 'sparkles',
    markerColor: '#5b43b5',
  },
  awaiting_verification: {
    label: 'Under Review',
    tone: 'warning',
    icon: 'search',
    markerColor: '#92400e',
  },
  verified: {
    label: 'Verified Barrier',
    tone: 'danger',
    icon: 'alert-triangle',
    markerColor: '#991b1b',
  },
  maintenance_assigned: {
    label: 'Assigned for Maintenance',
    tone: 'info',
    icon: 'wrench',
    markerColor: '#1e40af',
  },
  in_progress: {
    label: 'In Progress',
    tone: 'info',
    icon: 'wrench',
    markerColor: '#1e40af',
  },
  resolved: {
    label: 'Resolved',
    tone: 'success',
    icon: 'check-circle',
    markerColor: '#166534',
  },
  rejected: {
    label: 'Rejected / Duplicate',
    tone: 'neutral',
    icon: 'x-circle',
    markerColor: '#475569',
  },
};

export const SEVERITY_META = {
  low: { label: 'Low', tone: 'neutral' },
  medium: { label: 'Medium', tone: 'warning' },
  high: { label: 'High', tone: 'danger' },
  critical: { label: 'Critical', tone: 'danger' },
};

// Matches backend `ISSUE_CATEGORIES` exactly
export const BARRIER_CATEGORIES = [
  { value: 'blocked_ramp', label: 'Blocked ramp' },
  { value: 'damaged_ramp', label: 'Damaged ramp' },
  { value: 'broken_elevator', label: 'Broken elevator' },
  { value: 'obstructed_entrance', label: 'Obstructed entrance' },
  { value: 'blocked_pathway', label: 'Blocked pathway' },
  { value: 'uneven_surface', label: 'Uneven surface' },
  { value: 'stairs_no_alternative', label: 'Stairs without accessible alternative' },
  { value: 'construction_obstacle', label: 'Construction obstacle' },
  { value: 'other', label: 'Other accessibility barrier' },
];

export const TASK_STATUS_META = {
  assigned: { label: 'Assigned', tone: 'info' },
  in_progress: { label: 'In Progress', tone: 'info' },
  blocked_needs_parts: { label: 'Blocked — Needs Parts', tone: 'warning' },
  awaiting_verification: { label: 'Awaiting Verification', tone: 'warning' },
  completed: { label: 'Completed', tone: 'success' },
  reopened: { label: 'Reopened', tone: 'danger' },
};

export function formatCategoryLabel(value) {
  return BARRIER_CATEGORIES.find((c) => c.value === value)?.label || value || 'Other';
}

export function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}
