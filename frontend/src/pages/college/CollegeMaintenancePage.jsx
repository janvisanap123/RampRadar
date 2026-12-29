import React, { useEffect, useState } from 'react';
import Alert from '../../components/ui/Alert';
import { SeverityBadge, TaskStatusBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '../../components/states/SystemStates';
import { maintenanceApi } from '../../services';
import { formatDate } from '../../utils/statusConfig';

export default function CollegeMaintenancePage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await maintenanceApi.listTasks();
      setTasks(res.data || []);
    } catch (err) {
      setError(err.message || 'Could not load maintenance tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (taskId, approvalDecision) => {
    setMsg('');
    try {
      await maintenanceApi.updateTask(taskId, {
        approvalDecision,
        repairNote:
          approvalDecision === 'approve'
            ? 'Repair verified and approved by College Management.'
            : 'Task reopened for follow-up inspection.',
      });
      setMsg(
        approvalDecision === 'approve'
          ? 'Task approved! Linked report resolved and pathway reopened.'
          : 'Task reopened.',
      );
      await load();
    } catch (err) {
      setError(err.message || 'Failed to update task.');
    }
  };

  if (loading) return <LoadingState message="Loading maintenance tasks..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="rr-stack" style={{ gap: 16 }}>
      {msg && <Alert tone="success">{msg}</Alert>}
      {tasks.length === 0 ? (
        <EmptyState title="No maintenance tasks yet" message="Verify a report and assign a maintenance staff member to track repair work." />
      ) : (
        tasks.map((t) => (
          <Card
            key={t._id}
            title={t.reportId?.title || 'Maintenance Task'}
            subtitle={`Assigned to ${t.assignedStaffId?.fullName || 'Staff'} · ${formatDate(t.assignedDate)}`}
            action={
              <div className="rr-row">
                <SeverityBadge severity={t.priority} />
                <TaskStatusBadge status={t.currentStatus} />
              </div>
            }
          >
            <p style={{ marginBottom: 12 }}>{t.taskDescription}</p>
            {(t.beforeImages?.length > 0 || t.afterImages?.length > 0) && (
              <div className="rr-grid rr-grid-2" style={{ marginBottom: 12, gap: 12 }}>
                {t.beforeImages?.[0] && (
                  <div>
                    <p className="rr-hint">Before</p>
                    <img src={t.beforeImages[0].url} alt="Before repair" style={{ maxHeight: 160, borderRadius: 6 }} />
                  </div>
                )}
                {t.afterImages?.[0] && (
                  <div>
                    <p className="rr-hint">After</p>
                    <img src={t.afterImages[0].url} alt="After repair" style={{ maxHeight: 160, borderRadius: 6 }} />
                  </div>
                )}
              </div>
            )}
            {t.currentStatus === 'awaiting_verification' && (
              <div className="rr-row">
                <Button variant="primary" size="sm" onClick={() => decide(t._id, 'approve')}>
                  Approve Fix &amp; Resolve
                </Button>
                <Button variant="danger" size="sm" onClick={() => decide(t._id, 'reopen')}>
                  Reopen Task
                </Button>
              </div>
            )}
          </Card>
        ))
      )}
    </div>
  );
}
