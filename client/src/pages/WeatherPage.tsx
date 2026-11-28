import { useEffect, useState } from 'react';
import { CloudRain, Droplets, Info, LocateFixed, Thermometer, Wind } from 'lucide-react';
import { Alert, Badge, Card, Field, SectionHeader, StatePanel } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { api } from '../lib/api';
import type { WeatherData } from '../types';

const SAMPLE: WeatherData = {
  live: false,
  status: 'sample',
  current: {
    temperature: 22,
    feelsLike: 21,
    humidity: 68,
    windSpeed: 8,
    rainProbability: 30,
    main: 'Clouds',
    description: 'Illustrative cloudy conditions'
  },
  forecast: [
    { date: 'Example 1', minTemp: 18, maxTemp: 24, rainProbability: 20, condition: 'Clouds' },
    { date: 'Example 2', minTemp: 19, maxTemp: 26, rainProbability: 45, condition: 'Rain' },
    { date: 'Example 3', minTemp: 17, maxTemp: 23, rainProbability: 10, condition: 'Clear' }
  ],
  alerts: { available: false, reason: 'No alert provider connected.' },
  advisory: ['This is a layout example only. Do not use it for travel decisions.']
};

export function WeatherPage() {
  const { config, online } = useApp();
  const geo = useGeolocation();
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSample, setShowSample] = useState(false);
  const [pendingLocationLoad, setPendingLocationLoad] = useState(false);

  const load = async (latitude: number, longitude: number) => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.weather(latitude, longitude));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Weather could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!pendingLocationLoad) return;
    if (geo.error) {
      setPendingLocationLoad(false);
      return;
    }
    if (!geo.position) return;
    setPendingLocationLoad(false);
    setLat(geo.position.lat.toFixed(5));
    setLng(geo.position.lng.toFixed(5));
    void load(geo.position.lat, geo.position.lng);
  }, [pendingLocationLoad, geo.position?.lat, geo.position?.lng, geo.error]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const latitude = Number(lat);
    const longitude = Number(lng);
    if (
      lat.trim() === '' || lng.trim() === '' ||
      !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180
    ) {
      setError('Enter valid latitude and longitude values.');
      return;
    }
    void load(latitude, longitude);
  };

  const useCurrent = () => {
    if (geo.position) {
      void load(geo.position.lat, geo.position.lng);
      return;
    }
    setPendingLocationLoad(true);
    geo.request();
  };

  const displayed = showSample ? SAMPLE : data;

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Live weather</Badge>
        <h1>Weather conditions for your journey</h1>
        <p>Current conditions, forecast and travel advisories from OpenWeatherMap when a server key is configured. Example data is always clearly labelled and never presented as current.</p>
      </div>

      {!config?.integrations.weather.configured && (
        <Alert tone="warning" title="Live weather is not configured">
          Add <code>OPENWEATHERMAP_API_KEY</code> to the server <code>.env</code> file. The key stays on the server and is never exposed to the browser.
        </Alert>
      )}

      {!online && <Alert tone="danger" title="Offline">Live weather cannot be retrieved while offline. Any cached values are not shown as current.</Alert>}

      <Card>
        <SectionHeader eyebrow="Location" title="Choose a location" description="Provide coordinates or allow the browser to request your position." />
        <form onSubmit={submit}>
          <div className="grid grid-2">
            <Field label="Latitude" required><input className="input" inputMode="decimal" value={lat} onChange={(event) => setLat(event.target.value)} placeholder="23.8103" /></Field>
            <Field label="Longitude" required><input className="input" inputMode="decimal" value={lng} onChange={(event) => setLng(event.target.value)} placeholder="90.4125" /></Field>
          </div>
          <div className="row">
            <button className="btn btn-primary" type="submit" disabled={loading || !online}>{loading ? 'Retrieving…' : 'Get live weather'}</button>
            <button className="btn btn-outline" type="button" onClick={useCurrent} disabled={geo.status === 'requesting'}><LocateFixed size={17} /> Use my location</button>
            <button className="btn btn-ghost" type="button" onClick={() => setShowSample(!showSample)}><Info size={16} /> {showSample ? 'Hide illustrative example' : 'Show illustrative example'}</button>
          </div>
          {geo.error && <Alert tone="warning" title="Location unavailable">{geo.error}</Alert>}
          {error && <Alert tone="danger" title="Weather request failed">{error}</Alert>}
        </form>
      </Card>

      {displayed?.live && displayed.current && (
        <Card>
          <div className="weather-now">
            <div>
              <Badge tone="teal">Live · {displayed.source}</Badge>
              <p className="weather-temp">{displayed.current.temperature}°</p>
              <p className="weather-detail">{displayed.current.description} · feels like {displayed.current.feelsLike}°{displayed.current.location && ` · ${displayed.current.location}`}</p>
            </div>
            <div className="weather-metrics">
              <div className="metric"><Wind size={16} /><strong>{displayed.current.windSpeed ?? '—'} m/s</strong><span>Wind speed</span></div>
              <div className="metric"><Droplets size={16} /><strong>{displayed.current.humidity ?? '—'}%</strong><span>Humidity</span></div>
              <div className="metric"><CloudRain size={16} /><strong>{displayed.current.rainProbability}%</strong><span>Rain probability</span></div>
              <div className="metric"><Thermometer size={16} /><strong>{displayed.current.feelsLike}°</strong><span>Feels like</span></div>
            </div>
          </div>
          <p className="muted small" style={{ marginTop: 12 }}>
            Observed {displayed.observedAt ? new Date(displayed.observedAt).toLocaleString() : 'recently'}. {displayed.nearbyReportCount || 0} community reports near this location.
          </p>
        </Card>
      )}

      {displayed && !displayed.live && (
        <StatePanel
          kind={displayed.status === 'sample' ? 'info' : 'error'}
          title={displayed.status === 'sample' ? 'Illustrative example — not current weather' : 'Live weather unavailable'}
          description={displayed.status === 'sample' ? 'These values demonstrate the layout only and must not be used for travel decisions.' : displayed.reason || 'The provider did not return live data.'}
        />
      )}

      {displayed?.forecast.length ? (
        <Card>
          <SectionHeader eyebrow="Forecast" title={displayed.live ? 'Next five days' : 'Example forecast'} description={displayed.live ? 'Daily summary from the live forecast feed.' : 'Illustrative only.'} />
          <div className="forecast">
            {displayed.forecast.map((day) => (
              <div className="forecast-day" key={day.date}>
                <strong>{displayed.live ? new Date(day.date).toLocaleDateString(undefined, { weekday: 'short' }) : day.date}</strong>
                <span>{day.condition}</span>
                <p style={{ margin: '8px 0 4px', fontWeight: 800 }}>{day.minTemp}° / {day.maxTemp}°</p>
                <span><CloudRain size={12} /> {day.rainProbability}% rain</span>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {displayed?.alerts.available && displayed.alerts.items?.length ? (
        <Card>
          <SectionHeader title="Severe weather alerts" description="Active alerts from the configured provider." />
          <div className="list">
            {displayed.alerts.items.map((alert) => (
              <Alert key={alert.event} tone="danger" title={alert.event}>
                {alert.description} <span className="muted small">Valid until {new Date(alert.end).toLocaleString()}</span>
              </Alert>
            ))}
          </div>
        </Card>
      ) : displayed && !displayed.alerts.available && displayed.live ? (
        <StatePanel kind="info" title="No severe-weather alert feed is connected" description={displayed.alerts.reason || 'Check local official alerts before travelling.'} />
      ) : null}

      {displayed && (
        <Card>
          <SectionHeader title="Travel advisory" description="Generated only from available data. Always confirm conditions locally." />
          <ul>{displayed.advisory.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </Card>
      )}
    </div>
  );
}
