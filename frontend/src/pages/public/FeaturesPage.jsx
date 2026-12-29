import React from 'react';
import {
  BarChart3,
  Camera,
  Compass,
  Map,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';

const FEATURE_GROUPS = [
  {
    icon: Camera,
    title: 'Issue Reporting & GPS Capture',
    desc: 'Photo upload with preview, permission-based browser GPS (lat/lng/accuracy/timestamp), optional EXIF comparison, manual correction, and clear error states.',
  },
  {
    icon: Sparkles,
    title: 'Gemma 4 Multimodal Draft Analysis',
    desc: 'Backend-only integration with official Google Gemma 4 sending image + text together. Returns structured draft category, suggested priority, uncertainty notes, and verification checklist.',
  },
  {
    icon: Map,
    title: 'Interactive Campus Map',
    desc: 'Leaflet + OpenStreetMap viewer with zoom, pan, search, layer toggles, building markers, and distinct status indicators separating unverified reports from confirmed barriers.',
  },
  {
    icon: Compass,
    title: 'Accessibility-Aware Navigation',
    desc: 'Dedicated Navigate Campus experience combining outdoor GPS, QR-code indoor checkpoints, manual building/floor selection, and step-free verified routing.',
  },
  {
    icon: Wrench,
    title: 'Maintenance Workflow',
    desc: 'College Management assigns verified barriers to staff with priority and due dates. Staff update status, upload before-and-after evidence, and submit for approval.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & Audit Trails',
    desc: 'Institution-scoped KPIs, barrier categories, resolution tracking, and chronological audit logs documenting who verified, assigned, or resolved every issue.',
  },
];

export default function FeaturesPage() {
  return (
    <>
      <section className="rr-page-header">
        <div className="container">
          <span className="rr-eyebrow">Platform Capabilities</span>
          <h1 style={{ marginBottom: 12 }}>Features Built for Real Campus Operations</h1>
          <p style={{ color: 'var(--color-text-secondary)', maxWidth: 680, margin: 0 }}>
            Every module in RampRadar connects reporting, verification, maintenance, and accessible
            navigation inside a clean WCAG 2.2 AA interface.
          </p>
        </div>
      </section>

      <section className="rr-section">
        <div className="container">
          <div className="rr-grid rr-grid-3" style={{ gap: 20 }}>
            {FEATURE_GROUPS.map((feat) => {
              const Icon = feat.icon;
              return (
                <Card key={feat.title} variant="compact">
                  <div className="rr-icon-box" aria-hidden="true">
                    <Icon size={20} />
                  </div>
                  <h2 style={{ fontSize: '1.05rem', marginBottom: 8 }}>{feat.title}</h2>
                  <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                    {feat.desc}
                  </p>
                </Card>
              );
            })}
          </div>

          <div className="rr-cta-band" style={{ marginTop: 32 }}>
            <div className="rr-row" style={{ gap: 12 }}>
              <ShieldCheck size={24} color="#2864C7" aria-hidden="true" />
              <div>
                <h3 style={{ margin: 0 }}>Security &amp; Multi-College Isolation</h3>
                <p className="rr-hint" style={{ marginTop: 4 }}>
                  No API keys in frontend code. Real role &amp; college scoping enforced by backend
                  middleware once connected.
                </p>
              </div>
            </div>
            <Link to="/register" className="rr-btn rr-btn-primary">
              Create Student Account
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
