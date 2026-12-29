import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, ClipboardList, Users } from 'lucide-react';
import { Card, KpiCard } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataDisplay';
import { ErrorState, LoadingState } from '../../components/states/SystemStates';
import { analyticsApi } from '../../services';

export default function PlatformDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsApi.platform();
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState message="Loading platform analytics..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="rr-stack" style={{ gap: 24 }}>
      <div className="rr-grid rr-grid-4" style={{ gap: 16 }}>
        <KpiCard label="Registered Colleges" value={data?.totalColleges ?? 0} icon={Building2} />
        <KpiCard label="Total Students" value={data?.totalStudents ?? 0} icon={Users} />
        <KpiCard label="Active Reports" value={data?.activeIssues ?? 0} icon={ClipboardList} />
        <KpiCard label="Resolved Reports" value={data?.resolvedReports ?? 0} icon={CheckCircle2} />
      </div>

      <Card title="College-Wise Accessibility Activity">
        <DataTable
          caption="College statistics"
          rowKey="collegeId"
          rows={data?.collegeStats || []}
          emptyText="No reports submitted across colleges yet."
          columns={[
            { key: 'collegeName', label: 'College' },
            { key: 'totalReports', label: 'Total Reports' },
            { key: 'critical', label: 'Critical' },
            { key: 'resolved', label: 'Resolved' },
          ]}
        />
      </Card>
    </div>
  );
}
