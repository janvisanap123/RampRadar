import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Compass,
  Sparkles,
  Wrench,
} from 'lucide-react';
import Button from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/FormFields';
import { Card, KpiCard } from '../components/ui/Card';
import {
  AiDraftBadge,
  Badge,
  ReportStatusBadge,
  SeverityBadge,
  TaskStatusBadge,
} from '../components/ui/Badge';
import Alert from '../components/ui/Alert';
import Modal from '../components/ui/Modal';
import { DataTable, Stepper, Tabs } from '../components/ui/DataDisplay';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PreviewBanner,
} from '../components/states/SystemStates';
import { BARRIER_CATEGORIES } from '../utils/statusConfig';

const COLOR_SWATCHES = [
  { name: 'Light Purple', hex: '#F4F0FF', text: '#5B43B5' },
  { name: 'White', hex: '#FFFFFF', text: '#1E293B', border: true },
  { name: 'Primary Blue', hex: '#2864C7', text: '#FFFFFF' },
  { name: 'Deep Purple', hex: '#5B43B5', text: '#FFFFFF' },
  { name: 'Background', hex: '#F8F9FF', text: '#1E293B', border: true },
];

const SAMPLE_ROWS = [
  {
    id: 'SAMPLE-01',
    title: 'Sample blocked ramp notice',
    location: 'Example Block A (Sample)',
    status: 'pending_review',
    severity: 'high',
  },
  {
    id: 'SAMPLE-02',
    title: 'Sample elevator maintenance',
    location: 'Example Block B (Sample)',
    status: 'assigned',
    severity: 'critical',
  },
  {
    id: 'SAMPLE-03',
    title: 'Sample cleared doorway',
    location: 'Example Library (Sample)',
    status: 'resolved',
    severity: 'low',
  },
];

/**
 * Temporary Stage 2 page to visually inspect the RampRadar Design System
 * before Stage 3 replaces "/" with the full public website.
 */
export default function Stage2DesignSystem() {
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('buttons');
  const [note, setNote] = useState('');

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 48 }}>
      <div className="rr-stack" style={{ gap: 24 }}>
        <div>
          <Badge tone="ai" icon="sparkles">
            Stage 2 Complete — Design System Preview
          </Badge>
          <h1 style={{ marginTop: 12, marginBottom: 8 }}>RampRadar Design System</h1>
          <p style={{ color: 'var(--color-text-secondary)', maxWidth: 680, marginBottom: 0 }}>
            Reusable WCAG 2.2 AA components built from <strong>design.md</strong>. Public pages
            and role dashboards will be added in Stages 3 and 4 after your approval.
          </p>
        </div>

        <PreviewBanner note="This showcase displays sample UI tokens and placeholder rows solely to verify styling and accessibility. No live backend or Gemma 4 API is connected yet." />

        <Card title="1. Mandatory Colour Palette" subtitle="WCAG 2.2 AA verified pairings">
          <div className="rr-grid rr-grid-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 16 }}>
            {COLOR_SWATCHES.map((swatch) => (
              <div
                key={swatch.hex}
                style={{
                  background: swatch.hex,
                  color: swatch.text,
                  border: swatch.border ? '1px solid var(--color-border-strong)' : '1px solid transparent',
                  borderRadius: 'var(--radius-card)',
                  padding: 16,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{swatch.name}</div>
                <div className="mono" style={{ marginTop: 4 }}>{swatch.hex}</div>
              </div>
            ))}
          </div>
        </Card>

        <div className="rr-grid rr-grid-4" style={{ gap: 16 }}>
          <KpiCard label="Total Reports" value="—" meta="Awaiting backend API" icon={ClipboardList} />
          <KpiCard label="Verified Barriers" value="—" meta="Human review required" icon={AlertTriangle} />
          <KpiCard label="In Maintenance" value="—" meta="Assigned tasks" icon={Wrench} />
          <KpiCard label="Resolved" value="—" meta="Verified completions" icon={CheckCircle2} />
        </div>

        <Card title="2. Buttons, Badges & Alerts">
          <Tabs
            tabs={[
              { key: 'buttons', label: 'Buttons & Badges' },
              { key: 'forms', label: 'Forms & Stepper' },
              { key: 'states', label: 'System States' },
            ]}
            activeKey={activeTab}
            onChange={setActiveTab}
          />

          <div style={{ paddingTop: 20 }}>
            {activeTab === 'buttons' && (
              <div className="rr-stack" style={{ gap: 20 }}>
                <div className="rr-row">
                  <Button variant="primary">
                    <Compass size={16} aria-hidden="true" />
                    Primary Blue
                  </Button>
                  <Button variant="secondary">Secondary Outline</Button>
                  <Button variant="ai">
                    <Sparkles size={16} aria-hidden="true" />
                    Analyze with Gemma 4
                  </Button>
                  <Button variant="ghost">Ghost Action</Button>
                  <Button variant="danger">Reject / Danger</Button>
                  <Button variant="primary" onClick={() => setModalOpen(true)}>
                    Open Modal
                  </Button>
                </div>

                <div className="rr-row">
                  <AiDraftBadge />
                  <ReportStatusBadge status="pending_review" />
                  <ReportStatusBadge status="verified" />
                  <ReportStatusBadge status="assigned" />
                  <ReportStatusBadge status="resolved" />
                  <ReportStatusBadge status="rejected" />
                  <SeverityBadge severity="critical" />
                  <TaskStatusBadge status="awaiting_verification" />
                </div>

                <Alert tone="ai" title="Gemma 4 Draft Boundary">
                  AI observations are always wrapped in this distinct dashed lavender style so
                  students and management never mistake a draft for a verified fact.
                </Alert>
              </div>
            )}

            {activeTab === 'forms' && (
              <div className="rr-stack" style={{ gap: 16, maxWidth: 640 }}>
                <Stepper steps={['Photo & Location', 'Review AI Draft', 'Submitted']} currentIndex={1} />
                <Input
                  id="demo-title"
                  label="Barrier title"
                  required
                  placeholder="e.g. Blocked ramp outside entrance"
                  hint="Keep it short and specific so maintenance can locate it fast."
                />
                <Select id="demo-cat" label="Barrier category" required defaultValue="blocked_ramp">
                  {BARRIER_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
                <Textarea
                  id="demo-desc"
                  label="Description"
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Describe what you observed and which users may be affected."
                />
              </div>
            )}

            {activeTab === 'states' && (
              <div className="rr-stack" style={{ gap: 16 }}>
                <LoadingState message="Loading sample accessibility reports..." />
                <ErrorState
                  title="Backend Not Connected"
                  message="This shows how API or Gemma 4 failures are communicated honestly."
                />
                <EmptyState
                  title="No reports yet"
                  message="When connected, submitted reports will appear here with live verification status."
                />
              </div>
            )}
          </div>
        </Card>

        <Card title="3. Accessible Data Table (Sample Rows)" subtitle="Clearly marked preview rows">
          <DataTable
            caption="Sample accessibility reports table"
            rows={SAMPLE_ROWS}
            columns={[
              { key: 'id', label: 'ID', render: (r) => <span className="mono">{r.id}</span> },
              { key: 'title', label: 'Issue' },
              { key: 'location', label: 'Location' },
              { key: 'severity', label: 'Priority', render: (r) => <SeverityBadge severity={r.severity} /> },
              { key: 'status', label: 'Status', render: (r) => <ReportStatusBadge status={r.status} /> },
            ]}
          />
        </Card>
      </div>

      <Modal
        isOpen={modalOpen}
        title="Confirm Accessibility Verification"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              Got it
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          This dialog closes on click outside or pressing the <strong>Escape</strong> key for full
          keyboard accessibility.
        </p>
      </Modal>
    </div>
  );
}
