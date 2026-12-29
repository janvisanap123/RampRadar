import React from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  MapPin,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

const LIFECYCLE = [
  {
    step: 'Step 1',
    icon: Camera,
    role: 'Student / Reporter',
    title: 'Photograph the accessibility barrier',
    desc: 'Take or upload a clear photo (JPEG, PNG, or WebP) and add a short text description of what you observed.',
  },
  {
    step: 'Step 2',
    icon: MapPin,
    role: 'Browser GPS + Optional EXIF',
    title: 'Capture outdoor coordinates with permission',
    desc: 'RampRadar requests your current GPS location (latitude, longitude, accuracy, timestamp). If the photo also contains EXIF GPS data that differs, you choose the exact report location.',
  },
  {
    step: 'Step 3',
    icon: Sparkles,
    role: 'Centralised Gemma 4 Backend',
    title: 'Generate an unverified structured draft',
    desc: 'Both the image and description are analyzed by Google DeepMind Gemma 4 to suggest category, priority, visible evidence, uncertainty notes, and verification checks.',
  },
  {
    step: 'Step 4',
    icon: ClipboardCheck,
    role: 'Student Review → Management',
    title: 'Human review and official verification',
    desc: 'Students edit and confirm the draft before submitting. College Management verifies or rejects the report. Only verified blocking barriers close a pathway.',
  },
  {
    step: 'Step 5',
    icon: Wrench,
    role: 'Maintenance Staff',
    title: 'Repair work & completion evidence',
    desc: 'Assigned staff inspect location details, fix the barrier, add maintenance notes, upload completion proof photos, and submit for approval.',
  },
  {
    step: 'Step 6',
    icon: Compass,
    role: 'Campus Map & Navigation',
    title: 'Verified resolution reopens accessible routes',
    desc: 'Once College Management approves the fix, the report becomes Resolved, the map marker turns green, and accessible routing restores the pathway.',
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <section className="rr-page-header">
        <div className="container">
          <span className="rr-eyebrow">End-to-End Workflow</span>
          <h1 style={{ marginBottom: 12 }}>How RampRadar Turns Reports Into Safer Routes</h1>
          <p style={{ color: 'var(--color-text-secondary)', maxWidth: 680, margin: 0 }}>
            Every barrier moves through six accountable stages so students get honest information
            and campus teams stay coordinated.
          </p>
        </div>
      </section>

      <section className="rr-section">
        <div className="container rr-stack" style={{ gap: 16 }}>
          {LIFECYCLE.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} variant="compact">
                <div className="rr-row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', gap: 16 }}>
                  <div className="rr-workflow-icon" aria-hidden="true">
                    <Icon size={20} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="rr-row" style={{ gap: 8, marginBottom: 6 }}>
                      <Badge tone="info">{item.step}</Badge>
                      <Badge tone="neutral">{item.role}</Badge>
                    </div>
                    <h2 style={{ fontSize: '1.1rem', marginBottom: 6 }}>{item.title}</h2>
                    <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>{item.desc}</p>
                  </div>
                </div>
              </Card>
            );
          })}

          <div className="rr-cta-band" style={{ marginTop: 16 }}>
            <div className="rr-row" style={{ gap: 12 }}>
              <CheckCircle2 size={24} color="#166534" aria-hidden="true" />
              <div>
                <h3 style={{ margin: 0 }}>Ready to explore the four role dashboards?</h3>
                <p className="rr-hint" style={{ marginTop: 4 }}>
                  Sign in or use the clearly labeled Preview Role Switcher on the Login page.
                </p>
              </div>
            </div>
            <Link to="/login" className="rr-btn rr-btn-primary">
              Go to Sign In
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
