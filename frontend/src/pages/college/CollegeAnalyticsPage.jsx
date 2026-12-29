import React, { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataDisplay';
import { ErrorState, LoadingState } from '../../components/states/SystemStates';
import { analyticsApi, auditApi } from '../../services';
import { formatCategoryLabel, formatDate } from '../../utils/statusConfig';

export default function CollegeAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [a, l] = await Promise.all([analyticsApi.college(), auditApi.list()]);
        setAnalytics(a.data);
        setLogs(l.data || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingState message="Loading college analytics and audit logs..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      <Card title="Reports by Category">
        <DataTable
          caption="Category counts"
          rowKey="_id"
          rows={analytics?.byCategory || []}
          columns={[
            { key: '_id', label: 'Category', render: (r) => formatCategoryLabel(r._id) },
            { key: 'count', label: 'Count' },
          ]}
        />
      </Card>
      <Card title="College Audit Log">
        <DataTable
          caption="Recent college actions"
          rowKey="_id"
          rows={logs}
          columns={[
            { key: 'action', label: 'Action' },
            { key: 'actorRole', label: 'Role' },
            { key: 'entityType', label: 'Entity' },
            { key: 'createdAt', label: 'Date', render: (l) => formatDate(l.createdAt) },
          ]}
        />
      </Card>
    </div>
  );
}
