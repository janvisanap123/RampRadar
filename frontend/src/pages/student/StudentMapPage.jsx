import React, { useEffect, useState } from 'react';
import Alert from '../../components/ui/Alert';
import CampusMapView from '../../components/map/CampusMapView';
import { ErrorState, LoadingState } from '../../components/states/SystemStates';
import { useAuth } from '../../contexts/AuthContext';
import { campusApi, reportsApi } from '../../services';

export default function StudentMapPage() {
  const { user } = useAuth();
  const [bundle, setBundle] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    if (!user?.collegeId) return;
    setLoading(true);
    setError('');
    try {
      const [campusRes, repRes] = await Promise.all([
        campusApi.getBundle(user.collegeId),
        reportsApi.list({ scope: 'public_verified' }),
      ]);
      setBundle(campusRes.data);
      setReports(repRes.data || []);
    } catch (err) {
      setError(err.message || 'Could not load campus map.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user?.collegeId]);

  if (loading) return <LoadingState message="Loading live campus map..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="rr-stack" style={{ gap: 16 }}>
      {bundle?.college?.isPilotDataUnverified && (
        <Alert tone="warning" title="Campus Geometry Pending Verification">
          Parul University&apos;s institutional shell is registered, but building coordinates and
          verified pathway segments must be entered by College Management. Zero fake coordinates are
          displayed.
        </Alert>
      )}
      <CampusMapView
        center={bundle?.college?.campusCenter}
        buildings={bundle?.buildings || []}
        locations={bundle?.locations || []}
        pathways={bundle?.pathways || []}
        reports={reports}
        height={520}
      />
    </div>
  );
}
