import React from 'react';
import { AlertCircle } from 'lucide-react';

/**
 * Accessible labeled text input with helper text & inline error support.
 */
export function Input({
  id,
  label,
  required = false,
  hint,
  error,
  className = '',
  ...rest
}) {
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`rr-field ${className}`}>
      {label && (
        <label htmlFor={id} className="rr-label">
          {label}
          {required && (
            <span className="rr-required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <input
        id={id}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy || undefined}
        className={`rr-input ${error ? 'rr-input-error' : ''}`}
        {...rest}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="rr-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="rr-error-text" role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/**
 * Accessible labeled select dropdown.
 */
export function Select({
  id,
  label,
  required = false,
  hint,
  error,
  children,
  className = '',
  ...rest
}) {
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`rr-field ${className}`}>
      {label && (
        <label htmlFor={id} className="rr-label">
          {label}
          {required && (
            <span className="rr-required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <select
        id={id}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy || undefined}
        className={`rr-select ${error ? 'rr-input-error' : ''}`}
        {...rest}
      >
        {children}
      </select>
      {hint && !error && (
        <p id={`${id}-hint`} className="rr-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="rr-error-text" role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/**
 * Accessible labeled textarea with optional character counter.
 */
export function Textarea({
  id,
  label,
  required = false,
  hint,
  error,
  maxLength,
  value = '',
  className = '',
  ...rest
}) {
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`rr-field ${className}`}>
      <div className="rr-row-between">
        {label && (
          <label htmlFor={id} className="rr-label">
            {label}
            {required && (
              <span className="rr-required" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        {maxLength && (
          <span className="rr-hint tabular-nums">
            {String(value).length}/{maxLength}
          </span>
        )}
      </div>
      <textarea
        id={id}
        required={required}
        maxLength={maxLength}
        value={value}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy || undefined}
        className={`rr-textarea ${error ? 'rr-input-error' : ''}`}
        {...rest}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="rr-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="rr-error-text" role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
