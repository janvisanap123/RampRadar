import React, { useEffect, useState } from 'react';
import { Camera, MapPin, RefreshCw, Sparkles, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import Alert from '../../components/ui/Alert';
import { AiDraftBadge, ReportStatusBadge, SeverityBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Stepper } from '../../components/ui/DataDisplay';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import CampusMapView from '../../components/map/CampusMapView';
import { useAuth } from '../../contexts/AuthContext';
import { readPhotoExifGps, useGeolocation } from '../../hooks/useGeolocation';
import { aiApi, campusApi, reportsApi } from '../../services';
import { BARRIER_CATEGORIES, formatCategoryLabel } from '../../utils/statusConfig';

export default function ReportBarrierPage() {
  const { user } = useAuth();
  const gps = useGeolocation();

  const [campus, setCampus] = useState({ buildings: [], locations: [], pathways: [], college: null });
  const [step, setStep] = useState(0); // 0=form, 1=submitted & AI review

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [exifGps, setExifGps] = useState(null);
  const [manualPin, setManualPin] = useState(null);
  const [locationChoice, setLocationChoice] = useState('gps'); // gps | exif | manual

  const [form, setForm] = useState({
    title: '',
    issueCategory: 'blocked_ramp',
    severity: 'medium',
    buildingId: '',
    locationId: '',
    pathwayId: '',
    locationText: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const [savedReport, setSavedReport] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (!user?.collegeId) return;
    campusApi
      .getBundle(user.collegeId)
      .then((res) => setCampus(res.data || {}))
      .catch(() => {});
  }, [user?.collegeId]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = async (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setErrors((prev) => ({ ...prev, image: 'Only JPEG, PNG, or WebP images are allowed.' }));
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: 'Image must be 5 MB or smaller.' }));
      return;
    }

    setErrors((prev) => ({ ...prev, image: undefined }));
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));

    // Read optional EXIF GPS metadata (never assumed present)
    const extracted = await readPhotoExifGps(selected);
    setExifGps(extracted);

    // Automatically request permission for current outdoor GPS once photo is chosen
    gps.captureLocation();
  };

  const resolvedCoords =
    locationChoice === 'manual' && manualPin
      ? { ...manualPin, source: 'manual', accuracy: null }
      : locationChoice === 'exif' && exifGps
        ? { ...exifGps, source: 'exif', accuracy: null }
        : gps.location
          ? {
              latitude: gps.location.latitude,
              longitude: gps.location.longitude,
              accuracy: gps.location.accuracy,
              timestamp: gps.location.timestamp,
              source: 'gps',
            }
          : manualPin
            ? { ...manualPin, source: 'manual', accuracy: null }
            : null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (form.title.trim().length < 3) nextErrors.title = 'Enter a short title (min 3 characters).';
    if (form.description.trim().length < 5) nextErrors.description = 'Describe the barrier (min 5 characters).';
    setErrors(nextErrors);
    setApiError('');
    if (Object.keys(nextErrors).length > 0) return;

    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('description', form.description.trim());
    fd.append('issueCategory', form.issueCategory);
    fd.append('severity', form.severity);
    fd.append('locationText', form.locationText.trim());
    if (form.buildingId) fd.append('buildingId', form.buildingId);
    if (form.locationId) fd.append('locationId', form.locationId);
    if (form.pathwayId) fd.append('pathwayId', form.pathwayId);
    if (file) fd.append('image', file);
    if (resolvedCoords) {
      fd.append('latitude', String(resolvedCoords.latitude));
      fd.append('longitude', String(resolvedCoords.longitude));
      fd.append('locationSource', resolvedCoords.source);
      if (resolvedCoords.accuracy != null) fd.append('locationAccuracy', String(resolvedCoords.accuracy));
      if (resolvedCoords.timestamp) fd.append('locationCapturedAt', resolvedCoords.timestamp);
      if (resolvedCoords.source === 'manual') fd.append('manualOverride', 'true');
    }

    setSubmitting(true);
    try {
      const res = await reportsApi.create(fd);
      setSavedReport(res.data);
      setStep(1);
    } catch (err) {
      setApiError(err.message || 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  const runGemma4Analysis = async () => {
    if (!savedReport?._id) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await aiApi.analyzeReport(savedReport._id);
      setAiResult(res.data);
    } catch (err) {
      setAiError(
        err.message ||
          'Google Gemma 4 is temporarily unavailable. Your report stays safely saved for manual college review.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="rr-stack" style={{ gap: 20 }}>
      <Stepper
        steps={['Photo, GPS & Details', 'Saved & Gemma 4 Draft Analysis']}
        currentIndex={step}
      />

      {step === 0 && (
        <form onSubmit={handleSubmit} noValidate className="rr-stack" style={{ gap: 20 }}>
          <Card title="1. Upload Barrier Photograph" subtitle="JPEG, PNG, or WebP up to 5 MB">
            <div className="rr-stack" style={{ gap: 12 }}>
              <label
                htmlFor="barrier-photo"
                className="rr-btn rr-btn-secondary"
                style={{ alignSelf: 'flex-start' }}
              >
                <Camera size={16} aria-hidden="true" />
                {file ? 'Change Photograph' : 'Upload / Capture Photo'}
              </label>
              <input
                id="barrier-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="sr-only"
                onChange={handleFileChange}
              />
              <p className="rr-hint">
                Privacy reminder: please avoid capturing people&apos;s faces, ID cards, or license plates.
              </p>
              {errors.image && <p className="rr-error-text" role="alert">{errors.image}</p>}
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Preview of uploaded accessibility barrier"
                  style={{ maxHeight: 240, borderRadius: 8, objectFit: 'contain', background: '#f1f5f9' }}
                />
              )}
            </div>
          </Card>

          <Card
            title="2. Location Capture (GPS + Optional EXIF + Manual Pin)"
            subtitle="Requested only for reporting — RampRadar never tracks your location continuously"
          >
            <div className="rr-stack" style={{ gap: 14 }}>
              <div className="rr-row">
                <Button variant="secondary" size="sm" onClick={gps.captureLocation}>
                  <MapPin size={15} aria-hidden="true" />
                  {gps.status === 'loading' ? 'Detecting GPS...' : 'Detect My GPS Location'}
                </Button>
                {gps.status === 'error' && (
                  <Button variant="ghost" size="sm" onClick={gps.captureLocation}>
                    <RefreshCw size={14} aria-hidden="true" />
                    Retry GPS
                  </Button>
                )}
              </div>

              {gps.status === 'error' && (
                <Alert tone="warning" title="GPS Unavailable">
                  {gps.error}
                </Alert>
              )}

              {gps.location && (
                <Alert
                  tone={gps.location.isInaccurate ? 'warning' : 'success'}
                  title="Browser GPS Captured"
                >
                  <span className="mono">
                    {gps.location.latitude}, {gps.location.longitude}
                  </span>{' '}
                  (±{gps.location.accuracy}m)
                  {gps.location.isInaccurate && ' — Low accuracy detected; please verify on the map below.'}
                </Alert>
              )}

              {exifGps && (
                <Alert tone="info" title="Optional Photo EXIF GPS Found">
                  Embedded photo location:{' '}
                  <span className="mono">
                    {exifGps.latitude}, {exifGps.longitude}
                  </span>
                  . Choose below which location represents the actual barrier.
                </Alert>
              )}

              {(gps.location || exifGps || manualPin) && (
                <div className="rr-row" style={{ gap: 16, fontSize: '0.875rem' }}>
                  {gps.location && (
                    <label className="rr-row" style={{ gap: 6 }}>
                      <input
                        type="radio"
                        name="locSource"
                        checked={locationChoice === 'gps'}
                        onChange={() => setLocationChoice('gps')}
                      />
                      <span>Use Live GPS</span>
                    </label>
                  )}
                  {exifGps && (
                    <label className="rr-row" style={{ gap: 6 }}>
                      <input
                        type="radio"
                        name="locSource"
                        checked={locationChoice === 'exif'}
                        onChange={() => setLocationChoice('exif')}
                      />
                      <span>Use Photo EXIF</span>
                    </label>
                  )}
                  {manualPin && (
                    <label className="rr-row" style={{ gap: 6 }}>
                      <input
                        type="radio"
                        name="locSource"
                        checked={locationChoice === 'manual'}
                        onChange={() => setLocationChoice('manual')}
                      />
                      <span>Use Manual Map Pin</span>
                    </label>
                  )}
                </div>
              )}

              <p className="rr-hint">
                Optional: click anywhere on the map to place or correct the exact barrier pin manually.
              </p>
              <CampusMapView
                center={campus.college?.campusCenter}
                buildings={campus.buildings}
                locations={campus.locations}
                pathways={campus.pathways}
                currentLocation={gps.location}
                selectedPin={manualPin}
                onMapClick={(coords) => {
                  setManualPin(coords);
                  setLocationChoice('manual');
                }}
                height={280}
                showControls={false}
              />

              <Input
                id="rep-loc-text"
                label="Location description"
                placeholder="e.g. East entrance ramp outside Block B"
                value={form.locationText}
                onChange={(e) => setForm((prev) => ({ ...prev, locationText: e.target.value }))}
              />
            </div>
          </Card>

          <Card title="3. Barrier Details">
            <div className="rr-stack" style={{ gap: 16 }}>
              <Input
                id="rep-title"
                label="Issue title"
                required
                placeholder="e.g. Blocked wheelchair ramp"
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                error={errors.title}
              />

              <div className="rr-grid rr-grid-2" style={{ gap: 16 }}>
                <Select
                  id="rep-category"
                  label="Category"
                  value={form.issueCategory}
                  onChange={(e) => setForm((prev) => ({ ...prev, issueCategory: e.target.value }))}
                >
                  {BARRIER_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </Select>
                <Select
                  id="rep-severity"
                  label="Estimated priority"
                  value={form.severity}
                  onChange={(e) => setForm((prev) => ({ ...prev, severity: e.target.value }))}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </Select>
              </div>

              {(campus.buildings?.length > 0 || campus.locations?.length > 0) && (
                <div className="rr-grid rr-grid-2" style={{ gap: 16 }}>
                  <Select
                    id="rep-building"
                    label="Building (optional)"
                    value={form.buildingId}
                    onChange={(e) => setForm((prev) => ({ ...prev, buildingId: e.target.value }))}
                  >
                    <option value="">Select building...</option>
                    {campus.buildings.map((b) => (
                      <option key={b._id} value={b._id}>{b.name}</option>
                    ))}
                  </Select>
                  <Select
                    id="rep-pathway"
                    label="Affected pathway (optional)"
                    value={form.pathwayId}
                    onChange={(e) => setForm((prev) => ({ ...prev, pathwayId: e.target.value }))}
                  >
                    <option value="">Select pathway...</option>
                    {campus.pathways.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.pathwayType} ({p.distanceMeters}m)
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <Textarea
                id="rep-desc"
                label="Description"
                required
                maxLength={1000}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Explain what is blocking access and who may be affected."
                error={errors.description}
              />

              {apiError && (
                <Alert tone="danger" title="Submission Failed">
                  {apiError}
                </Alert>
              )}

              <div className="rr-row">
                <Button type="submit" variant="primary" disabled={submitting}>
                  <Upload size={16} aria-hidden="true" />
                  {submitting ? 'Saving Report...' : 'Submit Report to Database'}
                </Button>
              </div>
            </div>
          </Card>
        </form>
      )}

      {step === 1 && savedReport && (
        <div className="rr-stack" style={{ gap: 20 }}>
          <Alert tone="success" title="Report Saved to MongoDB Atlas!">
            Report <strong>{savedReport.title}</strong> is saved safely with status{' '}
            <strong>{savedReport.verificationStatus}</strong>. It is NOT yet marked as a verified
            fact until reviewed by College Management.
          </Alert>

          <Card
            variant="ai"
            title="Optional Multimodal Analysis — Google Gemma 4 ONLY"
            action={<AiDraftBadge />}
          >
            {!savedReport.imageUrl ? (
              <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
                No photograph was attached to this report, so Gemma 4 image+text analysis is skipped.
                College Management will review your text report manually.
              </p>
            ) : !aiResult ? (
              <div className="rr-stack" style={{ gap: 12 }}>
                <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
                  Send your uploaded photograph and description to our centralised backend{' '}
                  <strong>Google DeepMind Gemma 4</strong> service to draft a structured prediction.
                  No alternative AI models or fallbacks are used.
                </p>
                {aiError && (
                  <Alert tone="warning" title="Gemma 4 Currently Unavailable">
                    {aiError}
                  </Alert>
                )}
                <div>
                  <Button variant="ai" onClick={runGemma4Analysis} disabled={aiLoading}>
                    <Sparkles size={16} aria-hidden="true" />
                    {aiLoading ? 'Analyzing with Gemma 4...' : 'Analyze with Gemma 4'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rr-stack" style={{ gap: 12 }}>
                <div className="rr-row">
                  <ReportStatusBadge status="ai_analysis_completed" />
                  <SeverityBadge severity={aiResult.severityRecommendation} />
                  <span className="mono">Model: {aiResult.modelName}</span>
                </div>
                <p><strong>Detected category:</strong> {formatCategoryLabel(aiResult.detectedIssue)}</p>
                <p><strong>Condition:</strong> {aiResult.detectedCondition}</p>
                <p><strong>Explanation:</strong> {aiResult.explanation}</p>
                <p><strong>Recommended action:</strong> {aiResult.recommendedAction}</p>
                <p className="rr-hint">{aiResult.disclaimer}</p>
              </div>
            )}
          </Card>

          <div className="rr-row">
            <Link to="/student/reports" className="rr-btn rr-btn-primary">
              Track in My Reports
            </Link>
            <Button
              variant="secondary"
              onClick={() => {
                setSavedReport(null);
                setAiResult(null);
                setAiError('');
                setFile(null);
                setPreviewUrl('');
                setStep(0);
              }}
            >
              Submit Another Report
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
