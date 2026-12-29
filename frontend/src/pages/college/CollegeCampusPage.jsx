import React, { useEffect, useState } from 'react';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/FormFields';
import CampusMapView from '../../components/map/CampusMapView';
import { ErrorState, LoadingState } from '../../components/states/SystemStates';
import { useAuth } from '../../contexts/AuthContext';
import { campusApi } from '../../services';

export default function CollegeCampusPage() {
  const { user } = useAuth();
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const [bldg, setBldg] = useState({ name: '', code: '', floors: 2, hasElevator: false, hasAccessibleEntrance: true });
  const [loc, setLoc] = useState({ name: '', locationType: 'building_entrance', latitude: '', longitude: '', floor: 0, qrCheckpointCode: '' });
  const [pathForm, setPathForm] = useState({ startLocationId: '', endLocationId: '', distanceMeters: 50, pathwayType: 'ramp', hasRamp: true, isVerified: true });

  const load = async () => {
    if (!user?.collegeId) return;
    setLoading(true);
    setError('');
    try {
      const res = await campusApi.getBundle(user.collegeId);
      setBundle(res.data);
      const locs = res.data?.locations || [];
      if (locs.length >= 2 && !pathForm.startLocationId) {
        setPathForm((p) => ({ ...p, startLocationId: locs[0]._id, endLocationId: locs[1]._id }));
      }
    } catch (err) {
      setError(err.message || 'Could not load campus configuration.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user?.collegeId]);

  const addBuilding = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await campusApi.createBuilding({ ...bldg, floors: Number(bldg.floors), isVerified: true });
      setBldg({ name: '', code: '', floors: 2, hasElevator: false, hasAccessibleEntrance: true });
      setMsg('Building saved.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const addLocation = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await campusApi.createLocation({
        name: loc.name,
        locationType: loc.locationType,
        latitude: loc.latitude !== '' ? Number(loc.latitude) : null,
        longitude: loc.longitude !== '' ? Number(loc.longitude) : null,
        floor: Number(loc.floor),
        qrCheckpointCode: loc.qrCheckpointCode || null,
        isVerified: true,
      });
      setLoc({ name: '', locationType: 'building_entrance', latitude: '', longitude: '', floor: 0, qrCheckpointCode: '' });
      setMsg('Campus location saved.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const addPathway = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await campusApi.createPathway({
        ...pathForm,
        distanceMeters: Number(pathForm.distanceMeters),
      });
      setMsg('Campus pathway saved.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState message="Loading campus infrastructure..." />;

  const locations = bundle?.locations || [];

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      {error && <ErrorState message={error} onRetry={load} />}
      {msg && <Alert tone="success">{msg}</Alert>}

      <CampusMapView
        center={bundle?.college?.campusCenter}
        buildings={bundle?.buildings || []}
        locations={locations}
        pathways={bundle?.pathways || []}
        onMapClick={({ latitude, longitude }) =>
          setLoc((prev) => ({ ...prev, latitude: String(latitude), longitude: String(longitude) }))
        }
        height={380}
      />
      <p className="rr-hint" style={{ marginTop: -12 }}>
        Tip: click on the map above to fill verified latitude/longitude into the Add Location form below.
      </p>

      <div className="rr-grid rr-grid-3" style={{ gap: 16 }}>
        <Card title="Add Building">
          <form onSubmit={addBuilding} className="rr-stack" style={{ gap: 10 }}>
            <Input id="b-name" label="Name" required value={bldg.name} onChange={(e) => setBldg({ ...bldg, name: e.target.value })} />
            <Input id="b-code" label="Code" required value={bldg.code} onChange={(e) => setBldg({ ...bldg, code: e.target.value })} />
            <Input id="b-floors" type="number" min="1" label="Floors" value={bldg.floors} onChange={(e) => setBldg({ ...bldg, floors: e.target.value })} />
            <label className="rr-row" style={{ gap: 6, fontSize: '0.85rem' }}>
              <input type="checkbox" checked={bldg.hasElevator} onChange={(e) => setBldg({ ...bldg, hasElevator: e.target.checked })} />
              <span>Has elevator</span>
            </label>
            <Button type="submit" variant="primary" size="sm">Save Building</Button>
          </form>
        </Card>

        <Card title="Add Location (Node)">
          <form onSubmit={addLocation} className="rr-stack" style={{ gap: 10 }}>
            <Input id="l-name" label="Name" required value={loc.name} onChange={(e) => setLoc({ ...loc, name: e.target.value })} />
            <Select id="l-type" label="Type" value={loc.locationType} onChange={(e) => setLoc({ ...loc, locationType: e.target.value })}>
              <option value="building_entrance">Building Entrance</option>
              <option value="ramp_landing">Ramp Landing</option>
              <option value="elevator">Elevator</option>
              <option value="intersection">Intersection</option>
              <option value="gate">Gate</option>
              <option value="qr_checkpoint">QR Checkpoint</option>
            </Select>
            <div className="rr-grid rr-grid-2" style={{ gap: 8 }}>
              <Input id="l-lat" label="Latitude" value={loc.latitude} onChange={(e) => setLoc({ ...loc, latitude: e.target.value })} />
              <Input id="l-lng" label="Longitude" value={loc.longitude} onChange={(e) => setLoc({ ...loc, longitude: e.target.value })} />
            </div>
            <Input id="l-qr" label="QR Code (optional)" value={loc.qrCheckpointCode} onChange={(e) => setLoc({ ...loc, qrCheckpointCode: e.target.value })} />
            <Button type="submit" variant="primary" size="sm">Save Location</Button>
          </form>
        </Card>

        <Card title="Add Pathway (Edge)">
          <form onSubmit={addPathway} className="rr-stack" style={{ gap: 10 }}>
            <Select id="p-start" label="Start location" required value={pathForm.startLocationId} onChange={(e) => setPathForm({ ...pathForm, startLocationId: e.target.value })}>
              <option value="">Select...</option>
              {locations.map((l) => <option key={l._id} value={l._id}>{l.name}</option>)}
            </Select>
            <Select id="p-end" label="End location" required value={pathForm.endLocationId} onChange={(e) => setPathForm({ ...pathForm, endLocationId: e.target.value })}>
              <option value="">Select...</option>
              {locations.map((l) => <option key={l._id} value={l._id}>{l.name}</option>)}
            </Select>
            <div className="rr-grid rr-grid-2" style={{ gap: 8 }}>
              <Input id="p-dist" type="number" min="1" label="Distance (m)" value={pathForm.distanceMeters} onChange={(e) => setPathForm({ ...pathForm, distanceMeters: e.target.value })} />
              <Select id="p-type" label="Type" value={pathForm.pathwayType} onChange={(e) => setPathForm({ ...pathForm, pathwayType: e.target.value })}>
                <option value="walkway">Walkway</option>
                <option value="ramp">Ramp</option>
                <option value="corridor">Corridor</option>
                <option value="elevator_link">Elevator</option>
                <option value="stairs">Stairs</option>
              </Select>
            </div>
            <Button type="submit" variant="primary" size="sm" disabled={locations.length < 2}>
              Save Pathway
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
