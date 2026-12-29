import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import { AiDraftBadge, ReportStatusBadge, SeverityBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataDisplay';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { EmptyState, ErrorState, LoadingState } from '../../components/states/SystemStates';
import { aiApi, maintenanceApi, reportsApi, usersApi } from '../../services';
import { formatCategoryLabel, formatDate, ROLES } from '../../utils/statusConfig';

export default function CollegeReportsPage() {
  const [reports, setReports] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');

  const [blocksPathway, setBlocksPathway] = useState(false);
  const [mgmtNotes, setMgmtNotes] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [assignStaffId, setAssignStaffId] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [repRes, userRes] = await Promise.all([
        reportsApi.list(),
        usersApi.list({ role: ROLES.MAINTENANCE_STAFF }),
      ]);
      const list = repRes.data || [];
      setReports(list);
      const staffList = userRes.data || [];
      setStaff(staffList);
      if (staffList.length > 0 && !assignStaffId) setAssignStaffId(staffList[0].id);
      if (selected) {
        setSelected(list.find((r) => r._id === selected._id) || null);
      }
    } catch (err) {
      setError(err.message || 'Could not load college reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (verificationStatus) => {
    if (!selected) return;
    setBusy(true);
    setActionErr('');
    setActionMsg('');
    try {
      await reportsApi.updateStatus(selected._id, {
        verificationStatus,
        blocksPathway: verificationStatus === 'verified' ? blocksPathway : selected.blocksPathway,
        managementNotes: mgmtNotes,
        rejectionReason: verificationStatus === 'rejected' ? rejectReason : '',
      });
      setActionMsg(`Report marked as ${verificationStatus}.`);
      await load();
    } catch (err) {
      setActionErr(err.message || 'Failed to update report status.');
    } finally {
      setBusy(false);
    }
  };

  const assignTask = async () => {
    if (!selected || !assignStaffId) return;
    setBusy(true);
    setActionErr('');
    setActionMsg('');
    try {
      await maintenanceApi.createTask({
        reportId: selected._id,
        assignedStaffId: assignStaffId,
        priority: selected.severity,
        taskDescription: taskDesc.trim() || `Inspect and resolve: ${selected.title}`,
      });
      setActionMsg('Maintenance task assigned and staff notified.');
      setTaskDesc('');
      await load();
    } catch (err) {
      setActionErr(err.message || 'Could not assign maintenance task.');
    } finally {
      setBusy(false);
    }
  };

  const runAi = async () => {
    if (!selected) return;
    setBusy(true);
    setActionErr('');
    setActionMsg('');
    try {
      await aiApi.analyzeReport(selected._id);
      setActionMsg('Gemma 4 draft analysis updated.');
      await load();
    } catch (err) {
      setActionErr(err.message || 'Gemma 4 unavailable right now.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState message="Loading college reports queue..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      {reports.length === 0 ? (
        <EmptyState title="No accessibility reports yet" message="Reports submitted by students will appear here for verification." />
      ) : (
        <DataTable
          caption="College accessibility reports"
          rowKey="_id"
          rows={reports}
          columns={[
            {
              key: 'title',
              label: 'Issue',
              render: (r) => (
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', padding: 0, color: 'var(--color-primary-blue)', fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}
                  onClick={() => {
                    setSelected(r);
                    setBlocksPathway(Boolean(r.blocksPathway));
                    setMgmtNotes(r.managementNotes || '');
                    setActionMsg('');
                    setActionErr('');
                  }}
                >
                  {r.title}
                </button>
              ),
            },
            { key: 'cat', label: 'Category', render: (r) => formatCategoryLabel(r.issueCategory) },
            { key: 'sev', label: 'Priority', render: (r) => <SeverityBadge severity={r.severity} /> },
            { key: 'status', label: 'Status', render: (r) => <ReportStatusBadge status={r.verificationStatus} /> },
            { key: 'date', label: 'Submitted', render: (r) => formatDate(r.createdAt) },
          ]}
        />
      )}

      {selected && (
        <Card
          title={`Review: ${selected.title}`}
          subtitle={`${formatCategoryLabel(selected.issueCategory)} · ${selected.locationText || 'No text location'}`}
          action={<ReportStatusBadge status={selected.verificationStatus} />}
        >
          <div className="rr-stack" style={{ gap: 16 }}>
            {actionMsg && <Alert tone="success">{actionMsg}</Alert>}
            {actionErr && <Alert tone="danger">{actionErr}</Alert>}

            <p style={{ margin: 0 }}>{selected.description}</p>
            {selected.imageUrl && (
              <img src={selected.imageUrl} alt={selected.title} style={{ maxHeight: 240, borderRadius: 8 }} />
            )}

            <Card variant="ai" title="Gemma 4 AI Prediction" action={<AiDraftBadge />}>
              {selected.latestAiAnalysisId?.analysisStatus === 'completed' ? (
                <div className="rr-stack" style={{ gap: 6 }}>
                  <p style={{ margin: 0 }}><strong>Summary:</strong> {selected.latestAiAnalysisId.detectedCondition}</p>
                  <p style={{ margin: 0 }}><strong>Explanation:</strong> {selected.latestAiAnalysisId.explanation}</p>
                  <p className="rr-hint">{selected.latestAiAnalysisId.disclaimer}</p>
                </div>
              ) : (
                <div className="rr-row-between">
                  <span className="rr-hint">No completed Gemma 4 analysis stored for this report yet.</span>
                  {selected.imageUrl && (
                    <Button variant="ai" size="sm" onClick={runAi} disabled={busy}>
                      <Sparkles size={14} aria-hidden="true" />
                      Run Gemma 4
                    </Button>
                  )}
                </div>
              )}
            </Card>

            <Textarea
              id="mgmt-notes"
              label="Management verification notes"
              value={mgmtNotes}
              onChange={(e) => setMgmtNotes(e.target.value)}
            />
            <label className="rr-row" style={{ gap: 8, fontSize: '0.9rem' }}>
              <input
                type="checkbox"
                checked={blocksPathway}
                onChange={(e) => setBlocksPathway(e.target.checked)}
              />
              <span>Mark linked campus pathway as blocked when verifying</span>
            </label>

            <div className="rr-row">
              <Button variant="primary" disabled={busy} onClick={() => updateStatus('verified')}>
                Verify Barrier
              </Button>
              <Button variant="secondary" disabled={busy} onClick={() => updateStatus('resolved')}>
                Mark Resolved
              </Button>
            </div>

            <div className="rr-row" style={{ alignItems: 'flex-end' }}>
              <div style={{ flex: 1 }}>
                <Input
                  id="reject-reason"
                  label="Rejection reason (required if rejecting)"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              </div>
              <Button variant="danger" disabled={busy} onClick={() => updateStatus('rejected')}>
                Reject Report
              </Button>
            </div>

            {selected.isVerifiedFact && (
              <Card variant="compact" title="Assign Maintenance Staff">
                {staff.length === 0 ? (
                  <p className="rr-hint" style={{ margin: 0 }}>
                    No maintenance staff accounts exist yet. Register one under Users.
                  </p>
                ) : (
                  <div className="rr-stack" style={{ gap: 12 }}>
                    <Select
                      id="assign-staff"
                      label="Maintenance staff member"
                      value={assignStaffId}
                      onChange={(e) => setAssignStaffId(e.target.value)}
                    >
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.fullName} ({s.email})
                        </option>
                      ))}
                    </Select>
                    <Input
                      id="task-desc"
                      label="Repair instructions"
                      placeholder="Clear obstruction and confirm safe passage"
                      value={taskDesc}
                      onChange={(e) => setTaskDesc(e.target.value)}
                    />
                    <Button variant="primary" disabled={busy} onClick={assignTask}>
                      Assign Maintenance Task
                    </Button>
                  </div>
                )}
              </Card>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
