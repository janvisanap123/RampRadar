import React, { useMemo, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  useMapEvents,
} from 'react-leaflet';
import { Input } from '../ui/FormFields';
import { ReportStatusBadge, SeverityBadge } from '../ui/Badge';
import { formatCategoryLabel, formatDate, REPORT_STATUS_META } from '../../utils/statusConfig';

// General Vadodara / Parul University region used ONLY as initial map viewport when a
// college has not yet saved verified campusCenter coordinates.
// Individual building/pathway pins come strictly from MongoDB.
const DEFAULT_CENTER = [22.2887, 73.3634];

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(event) {
      if (onMapClick) {
        onMapClick({
          latitude: Number(event.latlng.lat.toFixed(7)),
          longitude: Number(event.latlng.lng.toFixed(7)),
        });
      }
    },
  });
  return null;
}

/**
 * Reusable interactive Leaflet + OpenStreetMap component.
 * Displays ONLY real database buildings, locations, pathways, reports, and optional route.
 */
export default function CampusMapView({
  center,
  buildings = [],
  locations = [],
  pathways = [],
  reports = [],
  routeCoordinates = [],
  currentLocation = null,
  selectedPin = null,
  onMapClick,
  height = 460,
  showControls = true,
}) {
  const [search, setSearch] = useState('');
  const [layers, setLayers] = useState({
    locations: true,
    pathways: true,
    reports: true,
  });

  const resolvedCenter =
    center?.lat != null && center?.lng != null
      ? [center.lat, center.lng]
      : DEFAULT_CENTER;

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [String(l._id), l])),
    [locations],
  );

  const query = search.trim().toLowerCase();
  const filteredLocations = locations.filter(
    (l) =>
      l.latitude != null &&
      l.longitude != null &&
      (!query || l.name.toLowerCase().includes(query) || l.locationType.toLowerCase().includes(query)),
  );
  const filteredBuildings = buildings.filter(
    (b) =>
      b.coordinates?.lat != null &&
      b.coordinates?.lng != null &&
      (!query || b.name.toLowerCase().includes(query) || b.code.toLowerCase().includes(query)),
  );
  const filteredReports = reports.filter(
    (r) =>
      r.latitude != null &&
      r.longitude != null &&
      (!query || r.title.toLowerCase().includes(query) || (r.locationText || '').toLowerCase().includes(query)),
  );

  const toggleLayer = (key) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="rr-stack" style={{ gap: 12 }}>
      {showControls && (
        <div className="rr-row-between" style={{ gap: 12 }}>
          <div style={{ flex: '1 1 240px', maxWidth: 360 }}>
            <Input
              id="campus-map-search"
              placeholder="Search buildings, locations, or issues..."
              aria-label="Search campus map"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="rr-row" style={{ gap: 14, fontSize: '0.875rem' }}>
            <label className="rr-row" style={{ gap: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={layers.locations} onChange={() => toggleLayer('locations')} />
              <span>Locations</span>
            </label>
            <label className="rr-row" style={{ gap: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={layers.pathways} onChange={() => toggleLayer('pathways')} />
              <span>Pathways</span>
            </label>
            <label className="rr-row" style={{ gap: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={layers.reports} onChange={() => toggleLayer('reports')} />
              <span>Issues</span>
            </label>
          </div>
        </div>
      )}

      <div
        style={{
          height,
          width: '100%',
          borderRadius: 'var(--radius-card)',
          overflow: 'hidden',
          border: '1px solid var(--color-border-subtle)',
        }}
      >
        <MapContainer
          center={resolvedCenter}
          zoom={16}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {onMapClick && <MapClickHandler onMapClick={onMapClick} />}

          {/* Pathways */}
          {layers.pathways &&
            pathways.map((p) => {
              const from = locationMap.get(String(p.startLocationId));
              const to = locationMap.get(String(p.endLocationId));
              if (!from || !to || from.latitude == null || to.latitude == null) return null;
              const isBlocked =
                p.obstructionStatus === 'blocked' ||
                p.accessibilityStatus === 'closed' ||
                p.accessibilityStatus === 'inaccessible';
              return (
                <Polyline
                  key={p._id}
                  positions={[
                    [from.latitude, from.longitude],
                    [to.latitude, to.longitude],
                  ]}
                  pathOptions={{
                    color: isBlocked ? '#991b1b' : p.isVerified ? '#166534' : '#64748b',
                    weight: isBlocked ? 5 : 4,
                    dashArray: isBlocked ? '8 6' : undefined,
                  }}
                >
                  <Popup>
                    <strong>{from.name} ↔ {to.name}</strong>
                    <div style={{ fontSize: '0.8rem', marginTop: 4 }}>
                      Type: {p.pathwayType} ({p.distanceMeters}m)<br />
                      Status: {p.accessibilityStatus} / {p.obstructionStatus}<br />
                      {p.isVerified ? 'Verified segment' : 'Unverified segment'}
                    </div>
                  </Popup>
                </Polyline>
              );
            })}

          {/* Active Calculated Accessible Route */}
          {routeCoordinates.length > 1 && (
            <Polyline
              positions={routeCoordinates.map((c) => [c.lat, c.lng])}
              pathOptions={{ color: '#2864c7', weight: 6 }}
            />
          )}

          {/* Buildings */}
          {layers.locations &&
            filteredBuildings.map((b) => (
              <CircleMarker
                key={`b-${b._id}`}
                center={[b.coordinates.lat, b.coordinates.lng]}
                radius={9}
                pathOptions={{ color: '#2864c7', fillColor: '#dbeafe', fillOpacity: 0.9, weight: 2 }}
              >
                <Popup>
                  <strong>{b.name} ({b.code})</strong>
                  <div style={{ fontSize: '0.8rem', marginTop: 4 }}>
                    Floors: {b.floors}<br />
                    Elevator: {b.hasElevator ? 'Yes' : 'No / Unverified'}<br />
                    Accessible Entrance: {b.hasAccessibleEntrance ? 'Yes' : 'No / Unverified'}
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Campus Locations / Nodes */}
          {layers.locations &&
            filteredLocations.map((l) => (
              <CircleMarker
                key={`l-${l._id}`}
                center={[l.latitude, l.longitude]}
                radius={6}
                pathOptions={{ color: '#5b43b5', fillColor: '#f4f0ff', fillOpacity: 0.95, weight: 2 }}
              >
                <Popup>
                  <strong>{l.name}</strong>
                  <div style={{ fontSize: '0.8rem', marginTop: 4 }}>
                    Type: {l.locationType.replaceAll('_', ' ')} (Floor {l.floor})<br />
                    {l.qrCheckpointCode ? `QR Checkpoint: ${l.qrCheckpointCode}` : null}
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Reported Accessibility Issues */}
          {layers.reports &&
            filteredReports.map((r) => {
              const meta = REPORT_STATUS_META[r.verificationStatus] || {};
              return (
                <CircleMarker
                  key={`r-${r._id}`}
                  center={[r.latitude, r.longitude]}
                  radius={8}
                  pathOptions={{
                    color: meta.markerColor || '#92400e',
                    fillColor: meta.markerColor || '#92400e',
                    fillOpacity: r.isVerifiedFact ? 0.9 : 0.45,
                    weight: 2,
                  }}
                >
                  <Popup>
                    <div style={{ minWidth: 200 }}>
                      <strong>{r.title}</strong>
                      <div style={{ margin: '6px 0', display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        <ReportStatusBadge status={r.verificationStatus} />
                        <SeverityBadge severity={r.severity} />
                      </div>
                      <div style={{ fontSize: '0.8rem' }}>
                        Category: {formatCategoryLabel(r.issueCategory)}<br />
                        Reported: {formatDate(r.createdAt)}<br />
                        {r.description}
                      </div>
                      {r.imageUrl && (
                        <img
                          src={r.imageUrl}
                          alt={`Reported barrier: ${r.title}`}
                          style={{ marginTop: 8, borderRadius: 4, maxHeight: 120, width: '100%', objectFit: 'cover' }}
                        />
                      )}
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {/* Current Browser GPS Pin */}
          {currentLocation && (
            <CircleMarker
              center={[currentLocation.latitude, currentLocation.longitude]}
              radius={8}
              pathOptions={{ color: '#166534', fillColor: '#22c55e', fillOpacity: 0.9, weight: 2 }}
            >
              <Popup>Your detected GPS location (±{currentLocation.accuracy}m)</Popup>
            </CircleMarker>
          )}

          {/* Manual Pin Selection */}
          {selectedPin && (
            <CircleMarker
              center={[selectedPin.latitude, selectedPin.longitude]}
              radius={8}
              pathOptions={{ color: '#5b43b5', fillColor: '#5b43b5', fillOpacity: 0.9, weight: 2 }}
            >
              <Popup>Selected Report Pin</Popup>
            </CircleMarker>
          )}
        </MapContainer>
      </div>

      <div className="rr-row" style={{ gap: 16, fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
        <span>● <strong>Blue line:</strong> Accessible route</span>
        <span>● <strong style={{ color: '#166534' }}>Green line:</strong> Verified pathway</span>
        <span>● <strong style={{ color: '#991b1b' }}>Red dashed:</strong> Blocked / inaccessible</span>
        <span>● <strong style={{ color: '#92400e' }}>Faded amber dot:</strong> Unverified report</span>
      </div>
    </div>
  );
}
