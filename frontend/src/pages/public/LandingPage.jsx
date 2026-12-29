import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AiDraftBadge, Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

const PROBLEMS = [
  {
    title: 'Blocked & damaged ramps',
    desc: 'Temporary clutter, steep slopes, or cracked concrete silently cut off wheelchair and scooter access.',
  },
  {
    title: 'Out-of-service elevators',
    desc: 'Students often discover a broken elevator only after crossing campus, causing missed classes and fatigue.',
  },
  {
    title: 'Invisible reporting loops',
    desc: 'Barriers reported by email lack structured photos, exact GPS locations, and status transparency.',
  },
];

const STEPS = [
  {
    icon: Camera,
    title: '1. Capture Photo & Location',
    desc: 'Upload a barrier photograph. RampRadar requests browser GPS permission for outdoor coordinates with manual correction.',
  },
  {
    icon: Sparkles,
    title: '2. Draft Analysis via Gemma 4',
    desc: 'Our backend sends both image and text strictly to Google DeepMind Gemma 4 to draft a structured, unverified observation.',
  },
  {
    icon: ClipboardCheck,
    title: '3. Management Verification',
    desc: 'Authorized college management reviews the photo, description, and AI draft before confirming any barrier.',
  },
  {
    icon: Wrench,
    title: '4. Maintenance & Route Update',
    desc: 'Assigned staff repair the issue and upload completion proof. Verified resolution reopens the pathway on the map.',
  },
];

const ROLE_BENEFITS = [
  {
    icon: Users,
    role: 'Students & Reporters',
    points: [
      'Report barriers with photo, description, and GPS',
      'Track verification and repair status clearly',
      'Discover verified accessible campus routes',
    ],
  },
  {
    icon: Building2,
    role: 'College Management',
    points: [
      'Review student reports alongside Gemma 4 drafts',
      'Verify barriers and control blocked pathways',
      'Assign maintenance and monitor campus analytics',
    ],
  },
  {
    icon: Wrench,
    role: 'Maintenance Staff',
    points: [
      'Focused list of assigned repair tasks and priorities',
      'Exact location details and campus map navigation',
      'Upload before-and-after proof for approval',
    ],
  },
  {
    icon: ShieldCheck,
    role: 'Platform Admin',
    points: [
      'Onboard and approve multiple colleges',
      'Manage accounts, roles, and platform settings',
      'Monitor cross-institution audit activity',
    ],
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="rr-hero">
        <div className="container rr-hero-grid">
          <div>
            <Badge tone="ai" icon="info">
              Pilot Institution: Parul University, Vadodara
            </Badge>
            <h1 className="rr-hero-title">
              Identify accessibility barriers. Understand their impact. Resolve them.
            </h1>
            <p className="rr-hero-copy">
              RampRadar is a campus accessibility management and navigation platform connecting
              students, college management, and maintenance teams — powered responsibly by Google
              DeepMind <strong>Gemma 4</strong> multimodal analysis.
            </p>
            <div className="rr-row" style={{ gap: 12 }}>
              <Link to="/register" className="rr-btn rr-btn-primary">
                Get Started
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/login" className="rr-btn rr-btn-secondary">
                Sign In / Preview Roles
              </Link>
              <Link to="/how-it-works" className="rr-btn rr-btn-ghost">
                How It Works
              </Link>
            </div>
          </div>

          {/* Clean functional workflow summary card instead of generic AI blobs */}
          <div className="rr-hero-panel" aria-label="RampRadar workflow overview">
            <div className="rr-row-between" style={{ marginBottom: 14 }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                Verified Accessibility Loop
              </span>
              <AiDraftBadge />
            </div>
            <div className="rr-stack" style={{ gap: 10 }}>
              <div className="rr-workflow-item">
                <span className="rr-workflow-icon" aria-hidden="true">
                  <MapPin size={18} />
                </span>
                <div>
                  <strong style={{ fontSize: '0.875rem' }}>Photo + Browser GPS</strong>
                  <p className="rr-hint">Outdoor coordinates captured with explicit permission.</p>
                </div>
              </div>
              <div className="rr-workflow-item">
                <span className="rr-workflow-icon" aria-hidden="true">
                  <Sparkles size={18} />
                </span>
                <div>
                  <strong style={{ fontSize: '0.875rem' }}>Gemma 4 Multimodal Draft</strong>
                  <p className="rr-hint">Analyzes image + text; always flagged as unverified.</p>
                </div>
              </div>
              <div className="rr-workflow-item">
                <span className="rr-workflow-icon" aria-hidden="true">
                  <CheckCircle2 size={18} color="#166534" />
                </span>
                <div>
                  <strong style={{ fontSize: '0.875rem' }}>Human Verification &amp; Routing</strong>
                  <p className="rr-hint">Only verified barriers update accessible route guidance.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="rr-section">
        <div className="container">
          <div className="rr-section-header">
            <span className="rr-eyebrow">The Campus Challenge</span>
            <h2 className="rr-section-title">
              Static maps miss the barriers students encounter every day
            </h2>
            <p className="rr-section-desc">
              A single blocked ramp or unannounced elevator outage can turn a routine walk between
              lectures into a safety hazard. RampRadar turns isolated frustrations into structured,
              trackable campus action.
            </p>
          </div>

          <div className="rr-grid rr-grid-3">
            {PROBLEMS.map((item) => (
              <Card key={item.title} variant="compact">
                <div className="rr-icon-box" aria-hidden="true">
                  <AlertTriangle size={20} />
                </div>
                <h3 style={{ marginBottom: 8 }}>{item.title}</h3>
                <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="rr-section rr-section-alt">
        <div className="container">
          <div className="rr-section-header">
            <span className="rr-eyebrow">How RampRadar Works</span>
            <h2 className="rr-section-title">From campus barrier to verified resolution</h2>
            <p className="rr-section-desc">
              Every report follows a transparent human-in-the-loop lifecycle so accessibility data
              stays trustworthy for everyone on campus.
            </p>
          </div>

          <div className="rr-grid rr-grid-4" style={{ gap: 20 }}>
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.title} variant="compact">
                  <div className="rr-icon-box rr-icon-box-blue" aria-hidden="true">
                    <Icon size={20} />
                  </div>
                  <h3 style={{ marginBottom: 8, fontSize: '0.975rem' }}>{step.title}</h3>
                  <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', margin: 0 }}>
                    {step.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Responsible AI & Campus Navigation Split */}
      <section className="rr-section rr-section-lavender">
        <div className="container rr-grid rr-grid-2" style={{ gap: 24 }}>
          <Card variant="ai" title="Gemma 4 Only — Honest Multimodal Co-Pilot">
            <p style={{ color: 'var(--color-text-secondary)' }}>
              RampRadar is designed exclusively around Google DeepMind <strong>Gemma 4</strong>{' '}
              through a centralised backend API. No Gemini, OpenAI, Claude, Llama, or fallback
              models are permitted.
            </p>
            <ul className="rr-check-list">
              <li>
                <CheckCircle2 size={16} color="#5B43B5" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Combines uploaded barrier photograph + student text description.</span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#5B43B5" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Drafts issue category, suggested severity, uncertainty notes, and checks.</span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#5B43B5" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Never presents AI output as a verified accessibility fact.</span>
              </li>
            </ul>
          </Card>

          <Card title="Accessibility-First Campus Navigation">
            <div className="rr-icon-box rr-icon-box-blue" aria-hidden="true">
              <Compass size={20} />
            </div>
            <p style={{ color: 'var(--color-text-secondary)' }}>
              Navigation prioritizes step-free, verified pathways over shortest distance — never
              routing students through a verified blocked entrance or ramp.
            </p>
            <ul className="rr-check-list">
              <li>
                <CheckCircle2 size={16} color="#2864C7" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Outdoor positioning via browser GPS (permission-gated).</span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#2864C7" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Indoor check-in via QR-code checkpoints &amp; manual floor selection.</span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#2864C7" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Clear notices whenever verified route data or backend is unavailable.</span>
              </li>
            </ul>
          </Card>
        </div>
      </section>

      {/* Role Benefits */}
      <section className="rr-section">
        <div className="container">
          <div className="rr-section-header">
            <span className="rr-eyebrow">Built For Four Roles</span>
            <h2 className="rr-section-title">One platform, tailored permissions for every team</h2>
            <p className="rr-section-desc">
              Multi-college SaaS architecture keeps institutional data isolated while giving each
              role a focused, uncluttered workspace.
            </p>
          </div>

          <div className="rr-grid rr-grid-2" style={{ gap: 20 }}>
            {ROLE_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.role} variant="compact">
                  <div className="rr-row" style={{ marginBottom: 12 }}>
                    <span className="rr-workflow-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <h3 style={{ margin: 0 }}>{item.role}</h3>
                  </div>
                  <ul className="rr-check-list">
                    {item.points.map((pt) => (
                      <li key={pt}>
                        <CheckCircle2
                          size={15}
                          color="#166534"
                          aria-hidden="true"
                          style={{ flexShrink: 0, marginTop: 2 }}
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="rr-section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="rr-cta-band">
            <div>
              <h2 style={{ marginBottom: 6 }}>Build accessible campuses together.</h2>
              <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
                Create a student account or open the role preview to explore RampRadar.
              </p>
            </div>
            <div className="rr-row">
              <Link to="/register" className="rr-btn rr-btn-primary">
                Register as Student
              </Link>
              <Link to="/features" className="rr-btn rr-btn-secondary">
                Explore Features
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
