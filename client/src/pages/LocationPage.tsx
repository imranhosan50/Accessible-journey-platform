import { useState } from 'react';
import { Crosshair, ExternalLink, LocateFixed, MapPin, Radio, ShieldAlert } from 'lucide-react';
import { MapPanel } from '../components/MapPanel';
import { Alert, Badge, Card, Field, SectionHeader, StatePanel } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { formatCoords, googleMapsUrl } from '../lib/geo';

export function LocationPage() {
  const geo = useGeolocation();
  const { online } = useApp();
  const position = geo.position;
  const [destination, setDestination] = useState('');
  const [destinationError, setDestinationError] = useState<string | null>(null);

  const statusCopy: Record<string, { title: string; body: string }> = {
    idle: { title: 'Location not requested', body: 'ClearPath asks for permission before reading your device position. Nothing is shown until you choose to share it.' },
    requesting: { title: 'Requesting location', body: 'Waiting for your browser or device to respond. This can take a few moments.' },
    denied: { title: 'Permission denied', body: geo.error || 'Enable location access in your browser settings, then try again.' },
    unavailable: { title: 'Geolocation unavailable', body: geo.error || 'This browser cannot provide a position.' },
    error: { title: 'Location error', body: geo.error || 'Your position could not be determined.' }
  };

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Real-time location</Badge>
        <h1>Your position, only when you share it</h1>
        <p>Browser Geolocation is used with explicit permission. If permission is denied or GPS is unavailable, ClearPath says so — it never simulates a live position.</p>
      </div>

      {!online && <Alert tone="danger" title="Offline">Your device may still provide GPS coordinates, but maps and live data cannot be fetched until you reconnect.</Alert>}

      <div className="grid grid-main">
        <div className="stack">
          <Card>
            <SectionHeader eyebrow="GPS status" title="Current position" description="Accuracy depends on your device, browser and surroundings." />
            {position ? (
              <>
                <div className="weather-metrics" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
                  <div className="metric"><MapPin size={16} /><strong style={{ fontSize: 14 }}>{formatCoords(position.lat, position.lng)}</strong><span>Latitude, longitude</span></div>
                  <div className="metric"><Crosshair size={16} /><strong>±{Math.round(position.accuracy)} m</strong><span>Accuracy</span></div>
                  <div className="metric"><Radio size={16} /><strong>{new Date(position.timestamp).toLocaleTimeString()}</strong><span>Last update</span></div>
                </div>
                <div className="row" style={{ marginTop: 18 }}>
                  <button className="btn btn-outline btn-sm" onClick={geo.request}><LocateFixed size={16} /> Refresh position</button>
                  {geo.watching ? (
                    <button className="btn btn-danger btn-sm" onClick={geo.stopWatch}>Stop continuous updates</button>
                  ) : (
                    <button className="btn btn-outline btn-sm" onClick={geo.startWatch}>Start continuous updates</button>
                  )}
                </div>
              </>
            ) : (
              <StatePanel
                kind={geo.status === 'denied' || geo.status === 'error' ? 'error' : 'info'}
                title={statusCopy[geo.status]?.title || 'Location not available'}
                description={statusCopy[geo.status]?.body}
                action={geo.status !== 'requesting' && (
                  <button className="btn btn-primary btn-sm" onClick={geo.request}>Allow location access</button>
                )}
              />
            )}
            {geo.watching && <p className="muted small" style={{ marginTop: 12 }}><Radio size={14} /> Continuous updates are active. You can stop them at any time.</p>}
          </Card>

          <Card>
            <SectionHeader eyebrow="Destination" title="Navigate from here" description="Open Google Maps walking directions using your confirmed coordinates." />
            <Field label="Where do you want to go?" required error={destinationError || undefined}>
              <input
                className="input"
                value={destination}
                onChange={(event) => {
                  setDestination(event.target.value);
                  if (destinationError) setDestinationError(null);
                }}
                placeholder="Place name or address"
              />
            </Field>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => {
                const value = destination.trim();
                if (!value) {
                  setDestinationError('Enter a place or address to open directions.');
                  return;
                }
                window.open(googleMapsUrl(value, position ? { lat: position.lat, lng: position.lng } : undefined), '_blank', 'noreferrer');
              }}
            >
              Open walking directions <ExternalLink size={16} />
            </button>
            {!position && <p className="muted small" style={{ marginTop: 10 }}><ShieldAlert size={14} /> Without a GPS position, directions open without a starting point.</p>}
          </Card>
        </div>

        <Card>
          <div className="card-head"><h3>Location map</h3><Badge tone={position ? 'green' : 'neutral'}>{position ? 'GPS active' : 'No GPS'}</Badge></div>
          <MapPanel
            center={position ? { lat: position.lat, lng: position.lng } : null}
            userLocation={position ? { lat: position.lat, lng: position.lng } : null}
            height={460}
          />
        </Card>
      </div>
    </div>
  );
}
