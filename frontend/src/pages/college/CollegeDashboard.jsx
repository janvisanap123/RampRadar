import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, KpiCard } from '../../components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '../../components/states/SystemStates';
import { analyticsApi } from '../../services';
import { formatCategoryLabel } from '../../utils/statusConfig';

export default function CollegeDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsApi.college();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Could not load college analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState message="Loading live college dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const chartData = (data?.byCategory || []).map((item) => ({
    name: formatCategoryLabel(item._id),
    count: item.count,
  }));

  return (
    <div className="rr-stack" style={{ gap: 24 }}>
      <div className="rr-grid rr-grid-4" style={{ gap: 16 }}>
        <KpiCard label="Total Reports" value={data?.totalReports ?? 0} icon={ClipboardList} />
        <KpiCard label="Pending Verification" value={data?.pendingVerification ?? 0} icon={Clock} />
        <KpiCard label="Critical Active" value={data?.criticalIssues ?? 0} icon={AlertTriangle} />
        <KpiCard label="Assigned Tasks" value={data?.assignedTasks ?? 0} icon={Wrench} />
      </div>

      <div className="rr-grid rr-grid-2" style={{ gap: 20 }}>
        <Card title="Reports by Barrier Category" subtitle="Live MongoDB aggregation">
          {chartData.length === 0 ? (
            <EmptyState title="No reports yet" message="Category trends appear once students submit reports." />
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={60} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2864c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Quick Management Actions" subtitle="Closed-loop accessibility governance">
          <div className="rr-stack" style={{ gap: 12 }}>
            <Link to="/college/reports" className="rr-btn rr-btn-primary">
              Review Reports &amp; AI Drafts
            </Link>
            <Link to="/college/maintenance" className="rr-btn rr-btn-secondary">
              Manage Maintenance Tasks ({data?.assignedTasks ?? 0})
            </Link>
            <Link to="/college/campus" className="rr-btn rr-btn-secondary">
              Configure Buildings, Locations &amp; Pathways
            </Link>
            <Link to="/college/users" className="rr-btn rr-btn-ghost">
              Register Maintenance Staff
            </Link>
            <div className="rr-row" style={{ gap: 6, color: 'var(--color-success-text)', fontSize: '0.875rem', marginTop: 6 }}>
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{data?.resolvedIssues ?? 0} verified barrier(s) resolved</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
