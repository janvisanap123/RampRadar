import React from 'react';
import { Check } from 'lucide-react';

/**
 * Accessible horizontal scrollable data table.
 */
export function DataTable({ caption, columns, rows, rowKey = 'id', emptyText = 'No records found.' }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="rr-card" style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
        <p style={{ margin: 0 }}>{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="rr-table-wrap">
      <table className="rr-table">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]}>
              {columns.map((col) => (
                <td key={col.key}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Accessible multi-step progress indicator (text + state icon, not color alone).
 */
export function Stepper({ steps, currentIndex }) {
  return (
    <ol className="rr-stepper" aria-label="Progress steps">
      {steps.map((label, index) => {
        const isDone = index < currentIndex;
        const isActive = index === currentIndex;
        return (
          <React.Fragment key={label}>
            <li
              className={`rr-step ${isActive ? 'rr-step-active' : ''} ${isDone ? 'rr-step-done' : ''}`.trim()}
              aria-current={isActive ? 'step' : undefined}
            >
              <span className="rr-step-dot" aria-hidden="true">
                {isDone ? <Check size={14} /> : index + 1}
              </span>
              <span>{label}</span>
            </li>
            {index < steps.length - 1 && <li className="rr-step-divider" aria-hidden="true" />}
          </React.Fragment>
        );
      })}
    </ol>
  );
}

/**
 * Accessible filter tabs.
 */
export function Tabs({ tabs, activeKey, onChange, label = 'Filter options' }) {
  return (
    <div className="rr-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={activeKey === tab.key}
          className="rr-tab"
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
