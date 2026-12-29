import React, { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataDisplay';
import { ErrorState, LoadingState } from '../../components/states/SystemStates';
import { auditApi, settingsApi } from '../../services';
import { formatDate } from '../../utils/statusConfig';

export function PlatformAuditPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    auditApi
      .list()
      .then((res) => setLogs(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading audit logs..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <Card title="Platform Audit Logs">
      <DataTable
        caption="Audit trail"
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
  );
}

export function PlatformSettingsPage() {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    settingsApi
      .list()
      .then((res) => setSettings(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading system settings..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="rr-stack" style={{ gap: 16 }}>
      {settings.map((s) => (
        <Card key={s._id} title={s.key} subtitle={s.description}>
          <pre style={{ margin: 0, overflowX: 'auto', fontSize: '0.8rem', background: '#f8f9ff', padding: 12, borderRadius: 6 }}>
            {JSON.stringify(s.value, null, 2)}
          </pre>
        </Card>
      ))}
    </div>
  );
}
