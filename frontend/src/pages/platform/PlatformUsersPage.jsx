import React, { useEffect, useState } from 'react';
import Alert from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataDisplay';
import { Input, Select } from '../../components/ui/FormFields';
import { ErrorState, LoadingState } from '../../components/states/SystemStates';
import { collegesApi, usersApi } from '../../services';
import { ROLE_LABELS, ROLES } from '../../utils/statusConfig';

export default function PlatformUsersPage() {
  const [users, setUsers] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: ROLES.COLLEGE_MANAGEMENT, collegeId: '' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [uRes, cRes] = await Promise.all([usersApi.list(), collegesApi.list()]);
      setUsers(uRes.data || []);
      const cols = cRes.data || [];
      setColleges(cols);
      if (cols.length > 0 && !form.collegeId) setForm((p) => ({ ...p, collegeId: cols[0]._id }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createAccount = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await usersApi.create({
        ...form,
        collegeId: form.role === ROLES.PLATFORM_ADMIN ? null : form.collegeId,
      });
      setForm({ ...form, fullName: '', email: '', password: '' });
      setMsg('User account created.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState message="Loading platform users..." />;

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      {error && <ErrorState message={error} onRetry={load} />}
      {msg && <Alert tone="success">{msg}</Alert>}

      <Card title="Provision Account">
        <form onSubmit={createAccount} className="rr-grid rr-grid-3" style={{ gap: 12, alignItems: 'end' }}>
          <Input id="pu-name" label="Full name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Input id="pu-email" type="email" label="Email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input id="pu-pass" type="password" label="Password (8+)" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <Select id="pu-role" label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {Object.values(ROLES).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </Select>
          <Select id="pu-col" label="College" disabled={form.role === ROLES.PLATFORM_ADMIN} value={form.collegeId} onChange={(e) => setForm({ ...form, collegeId: e.target.value })}>
            {colleges.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <Button type="submit" variant="primary">Create User</Button>
        </form>
      </Card>

      <DataTable
        caption="Platform users"
        rowKey="id"
        rows={users}
        columns={[
          { key: 'fullName', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Role', render: (u) => <Badge tone="ai">{ROLE_LABELS[u.role] || u.role}</Badge> },
          { key: 'accountStatus', label: 'Status' },
        ]}
      />
    </div>
  );
}
