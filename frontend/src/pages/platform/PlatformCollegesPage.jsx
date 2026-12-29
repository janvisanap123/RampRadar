import React, { useEffect, useState } from 'react';
import Alert from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataDisplay';
import { Input } from '../../components/ui/FormFields';
import { ErrorState, LoadingState } from '../../components/states/SystemStates';
import { collegesApi } from '../../services';

export default function PlatformCollegesPage() {
  const [colleges, setColleges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({ name: '', code: '', city: '', state: 'Gujarat' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await collegesApi.list();
      setColleges(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createCollege = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await collegesApi.create(form);
      setForm({ name: '', code: '', city: '', state: 'Gujarat' });
      setMsg('College registered (pending approval).');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const setApproval = async (id, verificationStatus) => {
    try {
      await collegesApi.updateApproval(id, { verificationStatus });
      setMsg(`College updated to ${verificationStatus}.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState message="Loading colleges..." />;

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      {error && <ErrorState message={error} onRetry={load} />}
      {msg && <Alert tone="success">{msg}</Alert>}

      <Card title="Onboard New College">
        <form onSubmit={createCollege} className="rr-grid rr-grid-4" style={{ gap: 12, alignItems: 'end' }}>
          <Input id="c-name" label="College name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input id="c-code" label="Code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <Input id="c-city" label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <Button type="submit" variant="primary">Register College</Button>
        </form>
      </Card>

      <DataTable
        caption="Registered colleges"
        rowKey="_id"
        rows={colleges}
        columns={[
          { key: 'name', label: 'College' },
          { key: 'code', label: 'Code', render: (c) => <span className="mono">{c.code}</span> },
          { key: 'city', label: 'City' },
          {
            key: 'status',
            label: 'Status',
            render: (c) => (
              <Badge tone={c.verificationStatus === 'approved' ? 'success' : 'warning'}>
                {c.verificationStatus}
              </Badge>
            ),
          },
          {
            key: 'actions',
            label: 'Action',
            render: (c) => (
              <div className="rr-row">
                {c.verificationStatus !== 'approved' && (
                  <Button size="sm" variant="primary" onClick={() => setApproval(c._id, 'approved')}>
                    Approve
                  </Button>
                )}
                {c.verificationStatus !== 'suspended' && (
                  <Button size="sm" variant="danger" onClick={() => setApproval(c._id, 'suspended')}>
                    Suspend
                  </Button>
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
