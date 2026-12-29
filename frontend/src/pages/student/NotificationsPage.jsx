import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '../../components/states/SystemStates';
import { notificationsApi } from '../../services';
import { formatDate } from '../../utils/statusConfig';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await notificationsApi.list();
      setItems(res.data?.notifications || []);
    } catch (err) {
      setError(err.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    try {
      await notificationsApi.markRead(id);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, readStatus: true } : n)));
    } catch {
      // Ignore quietly; reload refreshes truth.
    }
  };

  if (loading) return <LoadingState message="Loading notifications..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="All caught up"
        message="Updates about your reports, Gemma 4 analysis, and maintenance resolutions will appear here."
      />
    );
  }

  return (
    <div className="rr-stack" style={{ gap: 12 }}>
      {items.map((n) => (
        <Card key={n._id} variant={n.readStatus ? 'compact' : 'lavender'}>
          <div className="rr-row-between" style={{ gap: 12 }}>
            <div>
              <div className="rr-row" style={{ gap: 8, marginBottom: 4 }}>
                <strong>{n.title}</strong>
                {!n.readStatus && <Badge tone="info">New</Badge>}
              </div>
              <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                {n.message}
              </p>
              <p className="rr-hint" style={{ marginTop: 4 }}>{formatDate(n.createdAt)}</p>
            </div>
            {!n.readStatus && (
              <Button variant="secondary" size="sm" onClick={() => markRead(n._id)}>
                <Check size={14} aria-hidden="true" />
                Mark Read
              </Button>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
