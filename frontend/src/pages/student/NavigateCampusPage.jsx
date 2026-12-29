import React, { useEffect, useState } from 'react';
import { Compass, MapPin, QrCode } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/FormFields';
import CampusMapView from '../../components/map/CampusMapView';
import { ErrorState, LoadingState } from '../../components/states/SystemStates';
import { useAuth } from '../../contexts/AuthContext';
import { useGeolocation } from '../../hooks/useGeolocation';
import { campusApi, navigationApi } from '../../services';

export default function NavigateCampusPage() {
  const { user } = useAuth();
  const gps = useGeolocation();

  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [startId, setStartId] = useState('');
  const [endId, setEndId] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [wheelchairAccessible, setWheelchairAccessible] = useState(true);
  const [requireRampOrElevator, setRequireRampOrElevator] = useState(false);

  const [routeResult, setRouteResult] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');

  useEffect(() => {
    if (!user?.collegeId) return;
    (async () => {
      try {
        const res = await campusApi.getBundle(user.collegeId);
        setBundle(res.data);
        const locs = res.data?.locations || [];
        if (locs.length >= 2) {
          setStartId(locs[0]._id);
          setEndId(locs[1]._id);
        }
      } catch (err) {
        setError(err.message || 'Could not load campus locations.');
      } finally {
        setLoading(false);
      }
    })();
  }, [user?.collegeId]);

  const handleQrApply = () => {
    const match = (bundle?.locations || []).find(
      (l) => l.qrCheckpointCode && l.qrCheckpointCode.toLowerCase() === qrCode.trim().toLowerCase(),
    );
    if (match) {
      setStartId(match._id);
      setRouteError('');
    } else {
      setRouteError('No campus location matched that QR checkpoint code.');
    }
  };

  const handleFindRoute = async () => {
    if (!startId || !endId) {
      setRouteError('Please select both a starting location and a destination.');
      return;
    }
    setRouteError('');
    setRouteLoading(true);
    try {
      const res = await navigationApi.calculateRoute({
        startLocationId: startId,
        endLocationId: endId,
        wheelchairAccessible,
        requireRampOrElevator,
      });
      setRouteResult(res.data);
    } catch (err) {
      setRouteError(err.message || 'Could not calculate accessible route.');
    } finally {
      setRouteLoading(false);
    }
  };

  if (loading) return <LoadingState message="Loading campus navigation graph..." />;
  if (error) return <ErrorState message={error} />;

  const locations = bundle?.locations || [];
  const primary = routeResult?.primaryRoute;

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      {locations.length < 2 && (
        <Alert tone="warning" title="Campus Locations Not Configured Yet">
          College Management needs to add verified campus locations (nodes) and pathways (edges) in
          the Campus &amp; Map manager before accessible routes can be computed. We never fabricate
          imaginary routes.
        </Alert>
      )}

      <div className="rr-grid rr-grid-2" style={{ gap: 20, alignItems: 'start' }}>
        <Card title="Accessible Route Finder" subtitle="Outdoor GPS, indoor QR checkpoints & manual selection">
          <div className="rr-stack" style={{ gap: 14 }}>
            <div className="rr-row">
              <Button variant="secondary" size="sm" onClick={gps.captureLocation}>
                <MapPin size={15} aria-hidden="true" />
                {gps.status === 'loading' ? 'Detecting GPS...' : 'Detect Outdoor GPS'}
              </Button>
            </div>
            {gps.status === 'error' && <p className="rr-error-text">{gps.error}</p>}
            {gps.location && (
              <p className="rr-hint">
                GPS: <span className="mono">{gps.location.latitude}, {gps.location.longitude}</span>{' '}
                (±{gps.location.accuracy}m). Note: GPS is unreliable indoors; use QR checkpoints inside buildings.
              </p>
            )}

            <div className="rr-row" style={{ alignItems: 'flex-end' }}>
              <div style={{ flex: 1 }}>
                <Input
                  id="qr-code"
                  label="Indoor QR checkpoint code (optional)"
                  placeholder="e.g. LIB-FL1-A"
                  value={qrCode}
                  onChange={(e) => setQrCode(e.target.value)}
                />
              </div>
              <Button variant="secondary" onClick={handleQrApply}>
                <QrCode size={16} aria-hidden="true" />
                Apply
              </Button>
            </div>

            <Select
              id="nav-start"
              label="Starting location"
              value={startId}
              onChange={(e) => setStartId(e.target.value)}
            >
              <option value="">Select start...</option>
              {locations.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name} (Floor {l.floor})
                </option>
              ))}
            </Select>

            <Select
              id="nav-end"
              label="Destination"
              value={endId}
              onChange={(e) => setEndId(e.target.value)}
            >
              <option value="">Select destination...</option>
              {locations.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name} (Floor {l.floor})
                </option>
              ))}
            </Select>

            <label className="rr-row" style={{ gap: 8, fontSize: '0.9rem' }}>
              <input
                type="checkbox"
                checked={wheelchairAccessible}
                onChange={(e) => setWheelchairAccessible(e.target.checked)}
              />
              <span>Wheelchair accessible only (avoid stairs &amp; blocked paths)</span>
            </label>
            <label className="rr-row" style={{ gap: 8, fontSize: '0.9rem' }}>
              <input
                type="checkbox"
                checked={requireRampOrElevator}
                onChange={(e) => setRequireRampOrElevator(e.target.checked)}
              />
              <span>Require ramp or elevator links</span>
            </label>

            {routeError && <Alert tone="danger" title="Routing Error">{routeError}</Alert>}

            <Button
              variant="primary"
              fullWidth
              disabled={routeLoading || locations.length < 2}
              onClick={handleFindRoute}
            >
              <Compass size={16} aria-hidden="true" />
              {routeLoading ? 'Calculating...' : 'Find Accessible Route'}
            </Button>

            {primary && !primary.routeFound && (
              <Alert tone="warning" title="No Verified Accessible Route">
                {primary.accessibilitySummary}
              </Alert>
            )}

            {primary && primary.routeFound && (
              <div className="rr-card-lavender" style={{ padding: 16 }}>
                <p style={{ fontWeight: 700, marginBottom: 6 }}>
                  {primary.totalDistanceMeters}m · ~{primary.estimatedMinutes} min
                </p>
                <p className="rr-hint" style={{ marginBottom: 10 }}>
                  {primary.accessibilitySummary}
                </p>
                <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6, fontSize: '0.875rem' }}>
                  {primary.instructions.map((s) => (
                    <li key={s.step}>{s.text}</li>
                  ))}
                </ol>
                {primary.knownObstacles?.length > 0 && (
                  <p className="rr-hint" style={{ marginTop: 10 }}>
                    Avoided {primary.knownObstacles.length} blocked/inaccessible segment(s).
                  </p>
                )}
              </div>
            )}
          </div>
        </Card>

        <CampusMapView
          center={bundle?.college?.campusCenter}
          buildings={bundle?.buildings || []}
          locations={locations}
          pathways={bundle?.pathways || []}
          routeCoordinates={primary?.coordinates || []}
          currentLocation={gps.location}
          height={520}
        />
      </div>
    </div>
  );
}
