import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Search,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import { REPORT_STATUS_META, SEVERITY_META, TASK_STATUS_META } from '../../utils/statusConfig';

const ICON_MAP = {
  clock: Clock,
  search: Search,
  'alert-triangle': AlertTriangle,
  wrench: Wrench,
  'check-circle': CheckCircle2,
  'x-circle': XCircle,
  sparkles: Sparkles,
  info: Info,
};

/**
 * Accessible status badge — always pairs color with text label & icon (WCAG 2.2 AA).
 */
export function Badge({ children, tone = 'neutral', icon, className = '' }) {
  const Icon = icon ? ICON_MAP[icon] : null;
  return (
    <span className={`rr-badge rr-badge-${tone} ${className}`.trim()}>
      {Icon && <Icon size={13} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}

export function ReportStatusBadge({ status }) {
  const meta = REPORT_STATUS_META[status] || {
    label: status || 'Unknown',
    tone: 'neutral',
    icon: 'info',
  };
  return (
    <Badge tone={meta.tone} icon={meta.icon}>
      {meta.label}
    </Badge>
  );
}

export function SeverityBadge({ severity }) {
  const meta = SEVERITY_META[severity] || { label: severity || 'Unknown', tone: 'neutral' };
  const icon = severity === 'critical' || severity === 'high' ? 'alert-triangle' : 'info';
  return (
    <Badge tone={meta.tone} icon={icon}>
      {meta.label} Priority
    </Badge>
  );
}

export function TaskStatusBadge({ status }) {
  const meta = TASK_STATUS_META[status] || { label: status || 'Unknown', tone: 'neutral' };
  return (
    <Badge tone={meta.tone} icon={status === 'completed' ? 'check-circle' : 'wrench'}>
      {meta.label}
    </Badge>
  );
}

export function AiDraftBadge() {
  return (
    <Badge tone="ai" icon="sparkles">
      AI Draft — Not Yet Verified
    </Badge>
  );
}
