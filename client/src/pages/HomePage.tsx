import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CloudSun,
  FilePlus2,
  MapPin,
  Mic,
  Navigation,
  ShieldCheck
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useSpeech } from '../hooks/useSpeech';
import { Badge, Card, SectionHeader, StatePanel, Stat } from '../components/ui';
import type { AppNotification, Report } from '../types';

const quickActions = [
  { to: '/navigation', icon: Navigation, title: 'Plan an accessible route', body: 'See reported barriers and preference-aware walking directions.' },
  { to: '/report', icon: FilePlus2, title: 'Report a road problem', body: 'Share a barrier so others can travel with better awareness.' },
  { to: '/weather', icon: CloudSun, title: 'Check live weather', body: 'Review current conditions and travel advisories.' },
  { to: '/resources', icon: BookOpen, title: 'Explore wheelchair guides', body: 'Evidence-led information on chair types and considerations.' },
  { to: '/voice', icon: Mic, title: 'Use voice assistance', body: 'Speak a destination where browser speech features are supported.' },
  { to: '/safety', icon: ShieldCheck, title: 'Open Safety Center', body: 'See hazards, weather warnings and report updates together.' }
];

export function HomePage() {
  const { config, configError, online } = useApp();
  const { user } = useAuth();
  const speech = useSpeech();
  const [reports, setReports] = useState<Report[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.allSettled([api.reports({ limit: 100 }), api.notifications()]).then(([reportResult, noticeResult]) => {
      if (!active) return;
      setLoading(false);
      if (reportResult.status === 'fulfilled') setReports(reportResult.value.reports);
      if (noticeResult.status === 'fulfilled') setNotifications(noticeResult.value.notifications);
      const failed = [reportResult, noticeResult].filter((result) => result.status === 'rejected');
      if (failed.length) setError('Some dashboard data could not be loaded. Live integrations remain unavailable where keys are missing.');
    });
    return () => { active = false; };
  }, []);

  const verified = reports.filter((report) => report.status === 'verified').length;
  const pending = reports.filter((report) => report.status === 'pending').length;

  return (
    <div className="stack">
      <section className="hero">
        <div className="hero-content">
          <Badge tone="teal">Universal accessibility platform</Badge>
          <h1>Navigation <span>without barriers.</span></h1>
          <p>ClearPath combines community-reported road conditions, live weather and preference-aware navigation so you can plan with awareness — never with a false promise of safety.</p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/navigation"><Navigation size={18} /> Plan a route <ArrowRight size={17} /></Link>
            <Link className="btn btn-dark" to="/report"><FilePlus2 size={18} /> Report a barrier</Link>
          </div>
          <p className="hero-note">Your journey, your safety · A route is only called accessible when conditions are verified.</p>
        </div>
      </section>

      {!online && (
        <StatePanel kind="info" title="Offline mode" description="Live data is not being displayed as current. Reconnect to refresh maps, weather and reports." />
      )}

      {configError && (
        <StatePanel
          kind="error"
          title="Server configuration could not be loaded"
          description={`${configError} Integration badges below may be incomplete until the server is reachable.`}
        />
      )}
      {error && <StatePanel kind="error" title="Some data is unavailable" description={error} />}

      <div className="grid grid-4">
        <Card><Stat icon={<AlertTriangle size={20} />} label="Community reports" value={loading ? '—' : reports.length} note="Stored reports in this environment" /></Card>
        <Card><Stat icon={<ShieldCheck size={20} />} label="Verified reports" value={loading ? '—' : verified} note="Reviewed by a moderator" /></Card>
        <Card><Stat icon={<MapPin size={20} />} label="Awaiting review" value={loading ? '—' : pending} note="Unverified conditions" /></Card>
        <Card><Stat icon={<CloudSun size={20} />} label="Weather API" value={config?.integrations.weather.configured ? 'Key configured' : 'Not configured'} note={config?.integrations.weather.configured ? 'Live values require a successful request' : 'Add server API key'} /></Card>
      </div>

      <section>
        <SectionHeader
          eyebrow="Quick actions"
          title="What would you like to do?"
          description="Every tool is designed for large touch targets, keyboard access and screen readers."
        />
        <div className="grid grid-3">
          {quickActions.map(({ to, icon: Icon, title, body }) => (
            <Link key={to} to={to} className="card action-card">
              <div className="stat-icon"><Icon size={20} /></div>
              <h3 style={{ margin: '14px 0 6px' }}>{title}</h3>
              <p className="muted small">{body}</p>
              <span className="text-link" style={{ marginTop: 14 }}>Open <ArrowRight size={15} /></span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-2">
        <Card>
          <SectionHeader title="Safety snapshot" description="A cautious view of currently available information." />
          {loading ? (
            <StatePanel kind="loading" title="Loading reports" description="Checking stored road conditions." />
          ) : reports.length === 0 ? (
            <StatePanel kind="empty" title="No reports yet" description="Be the first to report an accessibility barrier in your area." action={<Link className="btn btn-primary btn-sm" to="/report">Create a report</Link>} />
          ) : (
            <div className="list">
              {reports.slice(0, 4).map((report) => (
                <div className="list-item" key={report.id}>
                  <div>
                    <strong>{report.category.replaceAll('_', ' ')}</strong>
                    <p>{report.description.slice(0, 110)}{report.description.length > 110 ? '…' : ''}</p>
                  </div>
                  <Badge tone={report.status === 'verified' ? 'green' : report.status === 'resolved' ? 'blue' : 'amber'}>{report.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="stack">
          <Card>
            <SectionHeader
              title="Integration status"
              description="Live services activate only when server-side credentials are configured."
            />
            <div className="list">
              <div className="list-item"><div><strong>Google Maps</strong><p>Directions and interactive map</p></div><Badge tone={config?.integrations.googleMaps.configured ? 'green' : 'neutral'}>{config?.integrations.googleMaps.configured ? 'Configured' : 'Setup needed'}</Badge></div>
              <div className="list-item"><div><strong>Weather API</strong><p>Current conditions and forecast</p></div><Badge tone={config?.integrations.weather.configured ? 'green' : 'neutral'}>{config?.integrations.weather.configured ? 'Configured' : 'Setup needed'}</Badge></div>
              <div className="list-item"><div><strong>AI road detection</strong><p>Requires a tested model or API</p></div><Badge tone={config?.integrations.ai.configured ? 'green' : 'neutral'}>{config?.integrations.ai.configured ? 'Configured' : 'Planned'}</Badge></div>
              <div className="list-item">
                <div><strong>Voice assistant</strong><p>Browser Web Speech API where supported</p></div>
                <Badge tone={speech.support.recognitionAvailable && speech.support.synthesisAvailable ? 'teal' : 'amber'}>
                  {speech.support.recognitionAvailable && speech.support.synthesisAvailable ? 'Available locally' : 'Limited in this browser'}
                </Badge>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeadWithLink />
            {notifications.length === 0 ? (
              <StatePanel kind="empty" title="No notices" description="Safety notices and report updates will appear here." />
            ) : (
              <div className="list">
                {notifications.slice(0, 3).map((note) => (
                  <div className="list-item" key={note.id}>
                    <div><strong>{note.title}</strong><p>{note.body.slice(0, 110)}</p></div>
                    {note.isDemo && <Badge tone="amber">Demo</Badge>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {!user && (
        <Card className="card-flat">
          <div className="spread">
            <div>
              <h3 style={{ marginBottom: 5 }}>Save your accessibility preferences</h3>
              <p className="muted small">Create an account to sync preferences across devices. Guest preferences stay on this device only.</p>
            </div>
            <Link className="btn btn-outline btn-sm" to="/auth">Sign in or create account</Link>
          </div>
        </Card>
      )}

    </div>
  );
}

function CardHeadWithLink() {
  return (
    <div className="card-head">
      <h3>Latest notices</h3>
      <Link className="text-link" to="/notifications">View all <ArrowRight size={15} /></Link>
    </div>
  );
}
