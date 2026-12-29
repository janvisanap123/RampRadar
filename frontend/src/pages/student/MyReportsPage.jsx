import React, { useEffect, useState } from 'react';
import { AiDraftBadge, ReportStatusBadge, SeverityBadge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataDisplay';
import { EmptyState, ErrorState, LoadingState } from '../../components/states/SystemStates';
import { reportsApi } from '../../services';
import { formatCategoryLabel, formatDate } from '../../utils/statusConfig';

export default function MyReportsPage() {
  const [reports, setReports] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await reportsApi.list();
      setReports(res.data || []);
    } catch (err) {
      setError(err.message || 'Could not load your reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState message="Loading your submitted reports..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      {reports.length === 0 ? (
        <EmptyState
          title="No reports yet"
          message="Your submitted accessibility reports and Gemma 4 draft predictions will appear here."
        />
      ) : (
        <DataTable
          caption="My submitted accessibility reports"
          rowKey="_id"
          rows={reports}
          columns={[
            {
              key: 'title',
              label: 'Issue',
              render: (r) => (
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: 'var(--color-primary-blue)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                  onClick={() => setSelected(r)}
                >
                  {r.title}
                </button>
              ),
            },
            { key: 'category', label: 'Category', render: (r) => formatCategoryLabel(r.issueCategory) },
            { key: 'severity', label: 'Priority', render: (r) => <SeverityBadge severity={r.severity} /> },
            { key: 'status', label: 'Status', render: (r) => <ReportStatusBadge status={r.verificationStatus} /> },
            { key: 'date', label: 'Submitted', render: (r) => formatDate(r.createdAt) },
          ]}
        />
      )}

      {selected && (
        <Card
          title={selected.title}
          subtitle={`${formatCategoryLabel(selected.issueCategory)} · ${selected.locationText || 'No text location'}`}
          action={<ReportStatusBadge status={selected.verificationStatus} />}
        >
          <p>{selected.description}</p>
          {selected.imageUrl && (
            <img
              src={selected.imageUrl}
              alt={`Barrier report: ${selected.title}`}
              style={{ maxHeight: 220, borderRadius: 8, marginBottom: 12 }}
            />
          )}
          {selected.latestAiAnalysisId?.analysisStatus === 'completed' && (
            <div className="rr-card-ai" style={{ padding: 16 }}>
              <div className="rr-row" style={{ marginBottom: 8 }}>
                <AiDraftBadge />
                <span className="mono">{selected.latestAiAnalysisId.modelName}</span>
              </div>
              <p style={{ margin: 0 }}>{selected.latestAiAnalysisId.explanation}</p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
