import React from 'react';
import { Card } from '../components/ui/Card';
import { PreviewBanner } from '../components/states/SystemStates';
import { useAuth } from '../contexts/AuthContext';
import { ROLE_LABELS } from '../utils/statusConfig';

/**
 * Temporary placeholder shown when a user switches into a Preview Role during Stage 3.
 * Stage 4 replaces these with the 4 complete role-based dashboards.
 */
export default function Stage4Placeholder() {
  const { user } = useAuth();
  const roleLabel = ROLE_LABELS[user?.role] || 'User';

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      <PreviewBanner note="You are viewing the Stage 3 DashboardLayout shell for this role. Full role-based dashboards, charts, and management tables will be implemented in Stage 4." />
      <Card title={`${roleLabel} Workspace — Scheduled for Stage 4`}>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: 0 }}>
          The role-specific sidebar navigation and responsive mobile drawer are active and
          verified. Approve <strong>Stage 4</strong> to build the full dashboards for Platform
          Admin, College Management, Student / Reporter, and Maintenance Staff.
        </p>
      </Card>
    </div>
  );
}
