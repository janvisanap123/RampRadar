import React, { useEffect, useState } from 'react';
import Alert from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataDisplay';
import { Input } from '../../components/ui/FormFields';
import { ErrorState, LoadingState } from '../../components/states/SystemStates';
import { usersApi } from '../../services';
import { ROLE_LABELS, ROLES } from '../../utils/statusConfig';

export default function CollegeUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', department: 'Facilities' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await usersApi.list();
      setUsers(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createStaff = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await usersApi.create({ ...form, role: ROLES.MAINTENANCE_STAFF });
      setForm({ fullName: '', email: '', password: '', department: 'Facilities' });
      setMsg('Maintenance staff account created.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState message="Loading college users..." />;

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      {error && <ErrorState message={error} onRetry={load} />}
      {msg && <Alert tone="success">{msg}</Alert>}

      <Card title="Register Maintenance Staff">
        <form onSubmit={createStaff} className="rr-grid rr-grid-4" style={{ gap: 12, alignItems: 'end' }}>
          <Input id="s-name" label="Full name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Input id="s-email" type="email" label="Email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input id="s-pass" type="password" label="Temp password (8+)" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <Button type="submit" variant="primary">Create Staff</Button>
        </form>
      </Card>

      <DataTable
        caption="College users directory"
        rowKey="id"
        rows={users}
        columns={[
          { key: 'fullName', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Role', render: (u) => <Badge tone="ai">{ROLE_LABELS[u.role] || u.role}</Badge> },
          { key: 'accountStatus', label: 'Status', render: (u) => <Badge tone={u.accountStatus === 'active' ? 'success' : 'danger'}>{u.accountStatus}</Badge> },
        ]}
      />
    </div>
  );
}
