import React from 'react';
import { CheckCircle2, Eye, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';

const PRINCIPLES = [
  {
    icon: ShieldCheck,
    title: 'Human Verification Before Fact',
    desc: 'An AI observation can assist reporting, but only authorized college management can verify a barrier and update official campus routes.',
  },
  {
    icon: Eye,
    title: 'Accessible By Design (WCAG 2.2 AA)',
    desc: 'Keyboard navigation, strong contrast ratios, visible focus rings, screen-reader labels, and plain-language errors are built into every screen.',
  },
  {
    icon: Lock,
    title: 'Privacy & Secret Protection',
    desc: 'Location is requested strictly inside the reporting flow—never tracked continuously. AI keys belong exclusively on the backend server.',
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="rr-page-header">
        <div className="container">
          <span className="rr-eyebrow">About RampRadar</span>
          <h1 style={{ marginBottom: 12 }}>
            Identify accessibility barriers. Understand their impact. Resolve them.
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', maxWidth: 680, margin: 0 }}>
            RampRadar is a student-built campus accessibility platform created for Hackcember
            (<em>Best Use of Gemma 4</em> track), designed around our pilot institution:{' '}
            <strong>Parul University, Vadodara, Gujarat, India</strong>.
          </p>
        </div>
      </section>

      <section className="rr-section">
        <div className="container rr-stack" style={{ gap: 24 }}>
          <Card title="Why We Built RampRadar">
            <p style={{ color: 'var(--color-text-secondary)', maxWidth: 780 }}>
              On large university campuses, physical accessibility changes constantly — ramps get
              blocked, elevators go offline, pathways crack, and construction detours appear
              without warning. Traditional email complaints rarely connect directly to maintenance
              accountability or student navigation maps. RampRadar closes that gap cleanly.
            </p>
            <p style={{ color: 'var(--color-text-secondary)', maxWidth: 780, marginBottom: 0 }}>
              While Parul University serves as our initial pilot context, RampRadar uses a
              multi-college SaaS architecture so any institution can onboard its own buildings,
              staff, and verified accessibility pathways without mixing private data.
            </p>
          </Card>

          <div className="rr-grid rr-grid-3">
            {PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} variant="compact">
                  <div className="rr-icon-box" aria-hidden="true">
                    <Icon size={20} />
                  </div>
                  <h3 style={{ marginBottom: 8 }}>{item.title}</h3>
                  <p style={{ color: 'var(--color-text-secondary)', margin: 0, fontSize: '0.9rem' }}>
                    {item.desc}
                  </p>
                </Card>
              );
            })}
          </div>

          <Card variant="ai" title="Strict Gemma 4 Only Policy">
            <ul className="rr-check-list">
              <li>
                <CheckCircle2 size={16} color="#5B43B5" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Only Google DeepMind Gemma 4 models via the official backend service are permitted.</span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#5B43B5" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>No Gemini, OpenAI GPT, Claude, Llama, Mistral, DeepSeek, or alternative fallback models.</span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#5B43B5" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>If the Gemma 4 service is unavailable, users receive an honest error and can still file a manual report.</span>
              </li>
            </ul>
            <div style={{ marginTop: 20 }}>
              <Link to="/how-it-works" className="rr-btn rr-btn-primary">
                See How It Works
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </>
  );
}
