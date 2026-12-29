import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  Compass,
  FilePlus2,
  History,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import BrandMark from '../components/ui/BrandMark';
import { Badge } from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { ROLE_LABELS, ROLES } from '../utils/statusConfig';

const NAV_BY_ROLE = {
  [ROLES.PLATFORM_ADMIN]: [
    { to: '/platform', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/platform/colleges', label: 'Colleges', icon: Building2 },
    { to: '/platform/users', label: 'Users & Roles', icon: Users },
    { to: '/platform/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/platform/monitoring', label: 'System & Audit', icon: Activity },
    { to: '/platform/settings', label: 'Settings', icon: Settings },
  ],
  [ROLES.COLLEGE_MANAGEMENT]: [
    { to: '/college', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/college/reports', label: 'Reports Queue', icon: ClipboardList },
    { to: '/college/maintenance', label: 'Maintenance Tasks', icon: Wrench },
    { to: '/college/campus', label: 'Campus & Map', icon: Map },
    { to: '/college/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/college/users', label: 'Users', icon: Users },
  ],
  [ROLES.STUDENT]: [
    { to: '/student', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/student/report', label: 'Report a Barrier', icon: FilePlus2 },
    { to: '/student/navigate', label: 'Navigate Campus', icon: Compass },
    { to: '/student/map', label: 'Campus Map', icon: Map },
    { to: '/student/reports', label: 'My Reports', icon: History },
    { to: '/student/notifications', label: 'Notifications', icon: Bell },
  ],
  [ROLES.MAINTENANCE_STAFF]: [
    { to: '/maintenance', label: 'My Tasks', icon: Wrench, end: true },
    { to: '/maintenance/map', label: 'Campus Map', icon: Map },
    { to: '/maintenance/history', label: 'Completed History', icon: History },
  ],
};

/**
 * Shared role-aware dashboard shell matching design.md Section 7.
 * Responsive: sticky sidebar on desktop, accessible slide-out drawer on tablet/mobile.
 */
export default function DashboardLayout({ title, headerAction }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || [];
  const roleLabel = ROLE_LABELS[user?.role] || 'User';

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [drawerOpen]);

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="rr-shell">
      <a href="#dashboard-main" className="skip-link">
        Skip to main content
      </a>

      <div
        className={`rr-drawer-backdrop ${drawerOpen ? 'open' : ''}`.trim()}
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={`rr-sidebar ${drawerOpen ? 'open' : ''}`.trim()}
        aria-label={`${roleLabel} navigation`}
      >
        <div className="rr-sidebar-brand">
          <div className="rr-row-between" style={{ marginBottom: 10 }}>
            <BrandMark to="/" />
            <Button
              variant="ghost"
              size="sm"
              className="rr-menu-btn"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={18} aria-hidden="true" />
            </Button>
          </div>
          <Badge tone="ai" icon="info">
            {roleLabel}
          </Badge>
        </div>

        <nav className="rr-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `rr-nav-link ${isActive ? 'active' : ''}`.trim()
                }
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="rr-sidebar-footer">
          <div style={{ fontSize: '0.8125rem' }}>
            <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
              {user?.fullName}
            </div>
            <div style={{ color: 'var(--color-text-secondary)', marginTop: 2 }}>
              {user?.email}
            </div>
            <div
              style={{
                marginTop: 6,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                color: 'var(--color-success-text)',
                fontSize: '0.75rem',
                fontWeight: 600,
              }}
            >
              <ShieldCheck size={13} aria-hidden="true" />
              Encrypted Session
            </div>
          </div>
          <Button variant="secondary" size="sm" fullWidth onClick={handleSignOut}>
            <LogOut size={15} aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </aside>

      <div className="rr-main-wrap">
        <header className="rr-topbar">
          <div className="rr-row">
            <Button
              variant="ghost"
              size="sm"
              className="rr-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-label="Open navigation menu"
            >
              <Menu size={20} aria-hidden="true" />
            </Button>
            <h1 style={{ fontSize: '1.25rem', margin: 0 }}>{title || roleLabel}</h1>
          </div>
          {headerAction && <div>{headerAction}</div>}
        </header>

        <main id="dashboard-main" className="rr-main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
