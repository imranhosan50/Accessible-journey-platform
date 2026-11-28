import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Bluetooth,
  BookOpen,
  CloudSun,
  FilePlus2,
  Home,
  MapPin,
  Menu,
  Mic,
  Moon,
  Navigation,
  PersonStanding,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  WifiOff,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

const navGroups: Array<{ label: string; items: Array<{ to: string; label: string; icon: ReactNode }> }> = [
  {
    label: 'Explore',
    items: [
      { to: '/', label: 'Home Dashboard', icon: <Home size={19} /> },
      { to: '/navigation', label: 'Smart Navigation', icon: <Navigation size={19} /> },
      { to: '/weather', label: 'Live Weather', icon: <CloudSun size={19} /> },
      { to: '/location', label: 'Real-Time Location', icon: <MapPin size={19} /> }
    ]
  },
  {
    label: 'Safety',
    items: [
      { to: '/conditions', label: 'Road Conditions', icon: <AlertTriangle size={19} /> },
      { to: '/report', label: 'Report a Problem', icon: <FilePlus2 size={19} /> },
      { to: '/safety', label: 'Safety Center', icon: <ShieldCheck size={19} /> },
      { to: '/notifications', label: 'Notifications', icon: <Bell size={19} /> }
    ]
  },
  {
    label: 'Tools',
    items: [
      { to: '/ai', label: 'AI Road Detection', icon: <Sparkles size={19} /> },
      { to: '/resources', label: 'Wheelchair Resources', icon: <BookOpen size={19} /> },
      { to: '/voice', label: 'Voice Assistant', icon: <Mic size={19} /> },
      { to: '/smart-wheelchair', label: 'Smart Wheelchair', icon: <Bluetooth size={19} /> }
    ]
  },
  {
    label: 'Account',
    items: [
      { to: '/profile', label: 'User Profile', icon: <User size={19} /> },
      { to: '/settings', label: 'Settings', icon: <Settings size={19} /> }
    ]
  }
];

export function AppShell() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { theme, setTheme, online, toasts, dismissToast, config } = useApp();
  const { user } = useAuth();
  const menuRef = useRef<HTMLButtonElement | null>(null);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (open) {
      sidebarRef.current?.focus();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      if (wasOpen.current) menuRef.current?.focus();
    }
    wasOpen.current = open;
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  const liveIntegrations = config
    ? [config.integrations.googleMaps.configured, config.integrations.weather.configured].filter(Boolean).length
    : 0;

  return (
    <div className="app-shell">
      {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}

      <aside
        id="main-navigation"
        ref={sidebarRef}
        tabIndex={-1}
        className={`sidebar ${open ? 'open' : ''}`}
        aria-label="Main navigation"
      >
        <div className="brand-row">
          <Link to="/" className="brand" onClick={() => setOpen(false)}>
            <span className="brand-mark" aria-hidden="true"><PersonStanding size={22} /></span>
            <span>
              <strong>ClearPath</strong>
              <small>Navigation Without Barriers</small>
            </span>
          </Link>
          <button className="icon-button sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="nav-groups">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-group-label">{group.label}</p>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <p className="mission-label">Mission</p>
          <p>Your journey, your safety.</p>
          <small>Accessibility information is never guaranteed without verification.</small>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button
            ref={menuRef}
            className="icon-button menu-button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-controls="main-navigation"
            aria-expanded={open}
          >
            <Menu size={22} />
          </button>
          <div className="topbar-title">
            <span className="topbar-eyebrow">ClearPath</span>
            <strong>Accessible journey platform</strong>
          </div>
          <div className="topbar-actions">
            <span className={`status-chip ${online ? 'online' : 'offline'}`}>
              {online ? <span className="pulse-dot" /> : <WifiOff size={14} />}
              {online ? 'Online' : 'Offline'}
            </span>
            <span className="status-chip" title="Configured live integrations">
              {liveIntegrations}/2 live APIs
            </span>
            <button
              className="icon-button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <Link to="/notifications" className="icon-button" aria-label="Notifications">
              <Bell size={20} />
            </Link>
            <Link to={user ? '/profile' : '/auth'} className="avatar-button" aria-label={user ? 'Your profile' : 'Sign in'}>
              {user ? user.name.charAt(0).toUpperCase() : <User size={18} />}
            </Link>
          </div>
        </header>

        {!online && (
          <div className="offline-banner" role="status">
            <WifiOff size={18} /> You are offline. Live maps, weather, GPS and reports cannot be shown as current.
          </div>
        )}

        <main id="main-content" className="page">
          <Outlet />
        </main>

        <footer className="app-footer">
          <span>ClearPath · Navigation Without Barriers</span>
          <span>Your journey, your safety · Conditions must be verified before a route is considered safe.</span>
        </footer>
      </div>

      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
            <span>{toast.message}</span>
            <button onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification"><X size={16} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
