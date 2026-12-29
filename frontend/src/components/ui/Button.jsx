import React from 'react';

/**
 * Accessible reusable button aligned with design.md.
 * Variants: primary | secondary | ai | ghost | danger | danger-solid
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  type = 'button',
  disabled = false,
  onClick,
  className = '',
  ...rest
}) {
  const classes = [
    'rr-btn',
    `rr-btn-${variant}`,
    size === 'sm' ? 'rr-btn-sm' : '',
    fullWidth ? 'rr-btn-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      onClick={onClick}
      {...rest}
    >
      {children}
    </button>
  );
}
