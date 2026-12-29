import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Upload, Wrench } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import { SeverityBadge, TaskStatusBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, KpiCard } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/FormFields';
import { EmptyState, ErrorState, LoadingState } from '../../components/states/SystemStates';
import { analyticsApi, maintenanceApi } from '../../services';
import { formatDate } from '../../utils/statusConfig';

export default function MaintenanceDashboard() {
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [notes, setNotes] = useState({});
  const [statuses, setStatuses] = useState({});

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [sRes, tRes] = await Promise.all([analyticsApi.maintenance(), maintenanceApi.listTasks()]);
      setStats(sRes.data);
      setTasks(tRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateTask = async (taskId) => {
    setMsg('');
    setError('');
    try {
      await maintenanceApi.updateTask(taskId, {
        currentStatus: statuses[taskId] || 'in_progress',
        repairNote: notes[taskId] || undefined,
      });
      setMsg('Task updated! Submissions awaiting verification are reviewed by College Management.');
      setNotes((prev) => ({ ...prev, [taskId]: '' }));
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const uploadEvidence = async (taskId, kind, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    fd.append('kind', kind);
    try {
      await maintenanceApi.uploadEvidence(taskId, fd);
      setMsg(`Uploaded ${kind} evidence photo.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState message="Loading your assigned tasks..." />;

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      {error && <ErrorState message={error} onRetry={load} />}
      {msg && <Alert tone="success">{msg}</Alert>}

      <div className="rr-grid rr-grid-3" style={{ gap: 16 }}>
        <KpiCard label="Assigned" value={stats?.assigned ?? 0} icon={Clock} />
        <KpiCard label="In Progress" value={stats?.inProgress ?? 0} icon={Wrench} />
        <KpiCard label="Completed" value={stats?.completed ?? 0} icon={CheckCircle2} />
      </div>

      {tasks.length === 0 ? (
        <EmptyState title="No tasks assigned" message="Assigned repair tasks from College Management will appear here." />
      ) : (
        tasks.map((t) => (
          <Card
            key={t._id}
            title={t.reportId?.title || 'Maintenance Task'}
            subtitle={`${t.reportId?.locationText || 'Campus'} · Assigned ${formatDate(t.assignedDate)}`}
            action={
              <div className="rr-row">
                <SeverityBadge severity={t.priority} />
                <TaskStatusBadge status={t.currentStatus} />
              </div>
            }
          >
            <div className="rr-stack" style={{ gap: 12 }}>
              <p style={{ margin: 0 }}>{t.taskDescription}</p>
              <div className="rr-row" style={{ alignItems: 'flex-end' }}>
                <div style={{ width: 220 }}>
                  <Select
                    id={`st-${t._id}`}
                    label="Update status"
                    value={statuses[t._id] || t.currentStatus}
                    onChange={(e) => setStatuses((p) => ({ ...p, [t._id]: e.target.value }))}
                  >
                    <option value="in_progress">In Progress</option>
                    <option value="blocked_needs_parts">Blocked — Needs Parts</option>
                    <option value="awaiting_verification">Ready for Verification</option>
                  </Select>
                </div>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <Input
                    id={`note-${t._id}`}
                    label="Repair note"
                    placeholder="Describe repair completed..."
                    value={notes[t._id] || ''}
                    onChange={(e) => setNotes((p) => ({ ...p, [t._id]: e.target.value }))}
                  />
                </div>
                <Button variant="primary" onClick={() => updateTask(t._id)}>
                  Save Update
                </Button>
              </div>
              <div className="rr-row">
                <label className="rr-btn rr-btn-secondary rr-btn-sm">
                  <Upload size={14} aria-hidden="true" />
                  Upload Before Photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => uploadEvidence(t._id, 'before', e.target.files?.[0])}
                  />
                </label>
                <label className="rr-btn rr-btn-secondary rr-btn-sm">
                  <Upload size={14} aria-hidden="true" />
                  Upload After Photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => uploadEvidence(t._id, 'after', e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
