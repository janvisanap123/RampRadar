import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import BrandMark from '../components/ui/BrandMark';
import Button from '../components/ui/Button';

/**
 * Public website layout shell with accessible header, skip link, and footer.
 */
export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="rr-public-header">
        <div className="container rr-public-header-inner">
          <BrandMark to="/" subtitle="Campus Accessibility" />

          <nav
            aria-label="Primary navigation"
            className={`rr-public-nav ${menuOpen ? 'open' : ''}`.trim()}
          >
            <NavLink to="/" end onClick={() => setMenuOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/about" onClick={() => setMenuOpen(false)}>
              About
            </NavLink>
            <NavLink to="/how-it-works" onClick={() => setMenuOpen(false)}>
              How It Works
            </NavLink>
            <NavLink to="/features" onClick={() => setMenuOpen(false)}>
              Features
            </NavLink>
            <Link
              to="/login"
              className="rr-btn rr-btn-secondary rr-btn-sm"
              onClick={() => setMenuOpen(false)}
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rr-btn rr-btn-primary rr-btn-sm"
              onClick={() => setMenuOpen(false)}
            >
              Get Started
            </Link>
          </nav>

          <Button
            variant="ghost"
            size="sm"
            className="rr-menu-btn"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </Button>
        </div>
      </header>

      <main id="main-content" style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer className="rr-public-footer">
        <div className="container">
          <div className="rr-grid rr-grid-3" style={{ gap: 32, marginBottom: 24 }}>
            <div>
              <BrandMark to="/" />
              <p style={{ marginTop: 12, color: 'var(--color-text-secondary)', maxWidth: 320 }}>
                Identify accessibility barriers. Understand their impact. Resolve them. Build
                accessible campuses.
              </p>
            </div>
            <div>
              <h3 style={{ fontSize: '0.9rem', marginBottom: 10 }}>Platform</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                <li><Link to="/about">About RampRadar</Link></li>
                <li><Link to="/how-it-works">How It Works</Link></li>
                <li><Link to="/features">Features</Link></li>
                <li><Link to="/login">Role Sign In</Link></li>
              </ul>
            </div>
            <div>
              <h3 style={{ fontSize: '0.9rem', marginBottom: 10 }}>Pilot Institution</h3>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', marginBottom: 8 }}>
                Parul University, Vadodara, Gujarat, India (Multi-college platform architecture).
              </p>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', margin: 0 }}>
                AI observations are unverified drafts powered exclusively by Google DeepMind Gemma 4
                via a secure backend API.
              </p>
            </div>
          </div>
          <div
            style={{
              borderTop: '1px solid var(--color-surface-subtle)',
              paddingTop: 16,
              color: 'var(--color-text-muted)',
              fontSize: '0.8125rem',
            }}
          >
            RampRadar — Hackcember Project (Best Use of Gemma 4 Track). Built with WCAG 2.2 AA
            accessibility as a core goal.
          </div>
        </div>
      </footer>
    </div>
  );
}
