import React from 'react';

/**
 * Reusable flat-first bordered card container.
 * Variants: default | compact | ai | lavender
 */
export function Card({
  children,
  title,
  subtitle,
  action,
  variant = 'default',
  className = '',
  ...rest
}) {
  const variantClass =
    variant === 'ai'
      ? 'rr-card-ai'
      : variant === 'lavender'
        ? 'rr-card-lavender'
        : variant === 'compact'
          ? 'rr-card rr-card-compact'
          : 'rr-card';

  return (
    <section className={`${variantClass} ${className}`.trim()} {...rest}>
      {(title || subtitle || action) && (
        <div className="rr-card-header">
          <div>
            {title && <h3 className="rr-card-title">{title}</h3>}
            {subtitle && <p className="rr-card-subtitle">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * Concise KPI metric card with tabular numerals.
 */
export function KpiCard({ label, value, meta, icon: Icon }) {
  return (
    <div className="rr-card rr-card-compact">
      <div className="rr-row-between" style={{ marginBottom: 6 }}>
        <p className="rr-kpi-label" style={{ margin: 0 }}>
          {label}
        </p>
        {Icon && <Icon size={18} color="#5B43B5" aria-hidden="true" />}
      </div>
      <p className="rr-kpi-value tabular-nums">{value}</p>
      {meta && <p className="rr-kpi-meta">{meta}</p>}
    </div>
  );
}
