import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CloudSun, LocateFixed, ShieldCheck } from 'lucide-react';
import { Alert, Badge, Card, SectionHeader, StatePanel } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { api } from '../lib/api';
import { categoryLabel, relativeTime, statusLabel } from '../lib/format';
import type { AppNotification, Report, WeatherData } from '../types';

export function SafetyPage() {
  const geo = useGeolocation();
  const { config } = useApp();
  const [reports, setReports] = useState<Report[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.allSettled([api.reports({ status: 'verified', limit: 20 }), api.notifications()]).then(([reportResult, noticeResult]) => {
      if (reportResult.status === 'fulfilled') setReports(reportResult.value.reports);
      if (noticeResult.status === 'fulfilled') setNotifications(noticeResult.value.notifications);
      if (reportResult.status === 'rejected' && noticeResult.status === 'rejected') {
        setError('Safety data could not be loaded from the server.');
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!geo.position || !config?.integrations.weather.configured) return;
    api.weather(geo.position.lat, geo.position.lng).then(setWeather).catch(() => setWeather(null));
  }, [geo.position?.lat, geo.position?.lng, config?.integrations.weather.configured]);

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Safety center</Badge>
        <h1>Travel with awareness</h1>
        <p>Verified condition reports, weather advisories and notices in one place. ClearPath does not declare a route safe unless its conditions have been properly verified.</p>
      </div>

      <Alert tone="warning" title="Safety principle">
        Treat every unverified report as a prompt to check locally. Emergency situations should be reported to local emergency services first.
      </Alert>

      <div className="grid grid-3">
        <Card><SectionHeader title="Verified hazards" description="Reviewed community reports." /><p style={{ fontSize: 30, fontWeight: 800, margin: 0 }}>{loading ? '—' : reports.length}</p></Card>
        <Card><SectionHeader title="Weather status" description="Requires location and server key." /><Badge tone={weather?.live ? 'green' : 'neutral'}>{weather?.live ? 'Live advisory' : config?.integrations.weather.configured ? 'Awaiting location' : 'Not configured'}</Badge></Card>
        <Card><SectionHeader title="Notices" description="System and demonstration notices." /><p style={{ fontSize: 30, fontWeight: 800, margin: 0 }}>{notifications.length}</p></Card>
      </div>

      {error && <StatePanel kind="error" title="Safety data unavailable" description={error} />}

      <div className="grid grid-2">
        <div className="stack">
          <Card>
            <SectionHeader eyebrow="Weather" title="Local advisory" description={geo.position ? 'Based on your shared coordinates.' : 'Share your location to include local weather.'} />
            {!geo.position ? (
              <StatePanel kind="info" title="Location not shared" description="Your weather advisory is omitted until you choose to share your position." action={<button className="btn btn-primary btn-sm" onClick={geo.request}><LocateFixed size={15} /> Use my location</button>} />
            ) : weather?.live ? (
              <div className="list">
                {weather.advisory.map((item, index) => (
                  <div className="list-item" key={index}><div><strong><CloudSun size={15} /> Advisory {index + 1}</strong><p>{item}</p></div></div>
                ))}
              </div>
            ) : (
              <StatePanel kind="info" title="No live weather advisory" description={weather?.reason || 'Connect an OpenWeatherMap key to see live conditions.'} />
            )}
            {geo.error && <Alert tone="warning" title="Location issue">{geo.error}</Alert>}
          </Card>

          <Card>
            <SectionHeader eyebrow="Verified reports" title="Reviewed road conditions" />
            {loading ? <StatePanel kind="loading" title="Loading verified reports" /> : reports.length === 0 ? (
              <StatePanel kind="empty" title="No verified hazards" description="No reviewed hazards are stored. This is not proof that all routes are clear." />
            ) : (
              <div className="list">
                {reports.map((report) => (
                  <div className="list-item" key={report.id}>
                    <div><strong><AlertTriangle size={15} /> {categoryLabel(report.category)}</strong><p>{report.description} · {statusLabel(report.status)} · {relativeTime(report.createdAt)}</p></div>
                    <Link className="text-link" to="/conditions">Details</Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="stack">
          <Card>
            <SectionHeader eyebrow="Notices" title="Alerts and updates" description="Demo notices are labelled and are not live events." />
            {notifications.length === 0 ? (
              <StatePanel kind="empty" title="No notices" description="Safety notices and report updates will appear here." />
            ) : (
              <div className="list">
                {notifications.map((note) => (
                  <div className="list-item notice-card" key={note.id}>
                    <div className="notice-title"><strong>{note.title}</strong>{note.isDemo && <Badge tone="amber">Demo</Badge>}</div>
                    <p>{note.body}</p>
                    <p className="muted small">{relativeTime(note.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <SectionHeader eyebrow="Checklist" title="Before you set out" />
            <ul>
              <li>Check the latest weather and surface conditions.</li>
              <li>Review recent reports for broken paths, drains and crossings.</li>
              <li>Confirm ramp availability and path width for your device.</li>
              <li>Tell someone your route if conditions are uncertain.</li>
            </ul>
            <p className="muted small" style={{ marginTop: 14 }}><ShieldCheck size={14} /> Your own observation and local advice remain essential.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
