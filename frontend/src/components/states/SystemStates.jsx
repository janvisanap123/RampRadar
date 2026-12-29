import React from 'react';
import { Inbox, Info, RefreshCw } from 'lucide-react';
import Alert from '../ui/Alert';
import Button from '../ui/Button';

/**
 * Accessible loading skeleton block.
 */
export function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="rr-card" role="status" aria-busy="true" aria-live="polite">
      <p style={{ marginBottom: 12, fontWeight: 500, color: 'var(--color-text-secondary)' }}>
        {message}
      </p>
      <div className="rr-stack" style={{ gap: 10 }}>
        <div className="rr-skeleton" style={{ height: 18, width: '55%' }} />
        <div className="rr-skeleton" style={{ height: 14, width: '90%' }} />
        <div className="rr-skeleton" style={{ height: 14, width: '75%' }} />
      </div>
    </div>
  );
}

/**
 * Accessible error state with optional retry action.
 */
export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load this information right now. Please try again.',
  onRetry,
}) {
  return (
    <Alert
      tone="danger"
      title={title}
      action={
        onRetry && (
          <Button variant="danger" size="sm" onClick={onRetry}>
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </Button>
        )
      }
    >
      {message}
    </Alert>
  );
}

/**
 * Clean centered empty state with one clear next action.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  message,
  actionLabel,
  onAction,
}) {
  return (
    <div className="rr-card" style={{ textAlign: 'center', padding: '40px 24px' }}>
      <div style={{ maxWidth: 440, margin: '0 auto' }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 8,
            background: 'var(--color-surface-lavender)',
            color: 'var(--color-deep-purple)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}
        >
          <Icon size={24} aria-hidden="true" />
        </div>
        <h3 style={{ marginBottom: 8 }}>{title}</h3>
        {message && (
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: actionLabel ? 20 : 0 }}>
            {message}
          </p>
        )}
        {actionLabel && onAction && (
          <Button variant="primary" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Honest indicator shown whenever sample/preview data is displayed because
 * the backend REST API is not yet connected.
 */
export function PreviewBanner({ note }) {
  return (
    <Alert tone="warning" title="Preview Mode — Backend API Not Connected">
      <div className="rr-row" style={{ gap: 8 }}>
        <Info size={14} aria-hidden="true" style={{ display: 'none' }} />
        <span>
          {note ||
            'Sample UI preview data is displayed below so you can test the interface. It is NOT live institutional data from Parul University, and real Gemma 4 AI analysis requires the backend API.'}
        </span>
      </div>
    </Alert>
  );
}
