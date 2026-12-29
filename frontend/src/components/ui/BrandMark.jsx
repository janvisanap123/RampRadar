import React from 'react';
import { Accessibility } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * RampRadar wordmark + restrained geometric icon mark.
 */
export default function BrandMark({ to = '/', subtitle }) {
  return (
    <Link to={to} className="rr-brand-link" aria-label="RampRadar home">
      <span className="rr-brand-mark" aria-hidden="true">
        <Accessibility size={20} strokeWidth={2.2} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
        <span>RampRadar</span>
        {subtitle && (
          <span
            style={{
              fontSize: '0.7rem',
              fontWeight: 500,
              color: 'var(--color-text-secondary)',
            }}
          >
            {subtitle}
          </span>
        )}
      </span>
    </Link>
  );
}
