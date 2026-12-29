import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Compass,
  FilePlus2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ReportStatusBadge } from '../../components/ui/Badge';
import { Card, KpiCard } from '../../components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '../../components/states/SystemStates';
import { useAuth } from '../../contexts/AuthContext';
import { analyticsApi, reportsApi } from '../../services';
import { formatCategoryLabel, formatDate } from '../../utils/statusConfig';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentReports, setRecentReports] = useState([]);
  const [verifiedAlerts, setVerifiedAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, myRes, publicRes] = await Promise.all([
        analyticsApi.reports(),
        reportsApi.list(),
        reportsApi.list({ scope: 'public_verified' }),
      ]);
      setStats(statsRes.data);
      setRecentReports((myRes.data || []).slice(0, 4));
      setVerifiedAlerts(
        (publicRes.data || []).filter((r) => r.verificationStatus !== 'resolved').slice(0, 4),
      );
    } catch (err) {
      setError(err.message || 'Could not load your dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <LoadingState message="Loading your live student dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="rr-stack" style={{ gap: 24 }}>
      <div>
        <h2 style={{ marginBottom: 4 }}>Welcome back, {user?.fullName}</h2>
        <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>
          Live data from MongoDB Atlas — report campus barriers or find verified accessible routes.
        </p>
      </div>

      <div className="rr-grid rr-grid-3" style={{ gap: 16 }}>
        <KpiCard label="My Submitted Reports" value={stats?.totalReports ?? 0} icon={ClipboardList} />
        <KpiCard label="Active / Pending" value={stats?.pendingReports ?? 0} icon={Clock} />
        <KpiCard label="Resolved" value={stats?.resolvedReports ?? 0} icon={CheckCircle2} />
      </div>

      <div className="rr-grid rr-grid-2" style={{ gap: 20 }}>
        <Card title="Report a Barrier" subtitle="Upload photo + GPS coordinates & optionally analyze with Gemma 4">
          <Link to="/student/report" className="rr-btn rr-btn-ai">
            <FilePlus2 size={16} aria-hidden="true" />
            New Accessibility Report
          </Link>
        </Card>
        <Card title="Navigate Campus" subtitle="Find step-free accessible routes avoiding verified blockers">
          <Link to="/student/navigate" className="rr-btn rr-btn-primary">
            <Compass size={16} aria-hidden="true" />
            Open Route Finder
          </Link>
        </Card>
      </div>

      <div className="rr-grid rr-grid-2" style={{ gap: 20 }}>
        <Card
          title="My Recent Reports"
          action={<Link to="/student/reports">View all</Link>}
        >
          {recentReports.length === 0 ? (
            <EmptyState
              title="No reports submitted yet"
              message="Report a campus barrier to help improve accessibility for everyone."
            />
          ) : (
            <div className="rr-stack" style={{ gap: 12 }}>
              {recentReports.map((r) => (
                <div
                  key={r._id}
                  style={{
                    padding: 12,
                    border: '1px solid var(--color-surface-subtle)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <div className="rr-row-between" style={{ gap: 8 }}>
                    <strong style={{ fontSize: '0.9rem' }}>{r.title}</strong>
                    <ReportStatusBadge status={r.verificationStatus} />
                  </div>
                  <p className="rr-hint" style={{ marginTop: 4 }}>
                    {formatCategoryLabel(r.issueCategory)} · {formatDate(r.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Active Verified Campus Alerts" subtitle="Confirmed by College Management">
          {verifiedAlerts.length === 0 ? (
            <EmptyState
              title="No active verified barriers"
              message="Confirmed campus obstructions will appear here once verified by College Management."
            />
          ) : (
            <div className="rr-stack" style={{ gap: 12 }}>
              {verifiedAlerts.map((r) => (
                <div
                  key={r._id}
                  style={{
                    padding: 12,
                    border: '1px solid var(--color-danger-border)',
                    background: 'var(--color-danger-bg)',
                    borderRadius: 'var(--radius-control)',
                  }}
                >
                  <div className="rr-row-between" style={{ gap: 8 }}>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--color-danger-text)' }}>
                      {r.title}
                    </strong>
                    <ReportStatusBadge status={r.verificationStatus} />
                  </div>
                  <p style={{ fontSize: '0.8rem', margin: '4px 0 0', color: 'var(--color-danger-text)' }}>
                    {r.locationText || formatCategoryLabel(r.issueCategory)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
