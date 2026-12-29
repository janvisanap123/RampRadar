import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';

const ALERT_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
  ai: Sparkles,
};

/**
 * Accessible alert banner. Uses role="alert" for urgent errors/warnings.
 */
export default function Alert({
  tone = 'info',
  title,
  children,
  action,
  className = '',
}) {
  const Icon = ALERT_ICONS[tone] || Info;
  const role = tone === 'danger' || tone === 'warning' ? 'alert' : 'status';

  return (
    <div className={`rr-alert rr-alert-${tone} ${className}`.trim()} role={role}>
      <Icon size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
      <div className="rr-alert-content">
        {title && <p className="rr-alert-title">{title}</p>}
        <div className="rr-alert-body">{children}</div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
