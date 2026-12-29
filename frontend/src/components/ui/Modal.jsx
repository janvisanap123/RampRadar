import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import Button from './Button';

/**
 * Accessible modal dialog with Escape-key closing and labeled title.
 */
export default function Modal({ isOpen, title, onClose, children, footer }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="rr-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        className="rr-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rr-modal-title"
      >
        <div className="rr-modal-header">
          <h2 id="rr-modal-title" style={{ margin: 0, fontSize: '1.2rem' }}>
            {title}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={18} aria-hidden="true" />
          </Button>
        </div>
        <div>{children}</div>
        {footer && <div className="rr-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
