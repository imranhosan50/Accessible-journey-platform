import { env } from '../../config/env.js';
import { serviceUnavailable } from '../../lib/HttpError.js';
import { haversineKm } from '../../lib/geo.js';
import { store } from '../../repositories/store.js';

const BASE = 'https://api.openweathermap.org/data/2.5';

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(9000) });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw serviceUnavailable(body.message || 'The weather provider is unavailable right now.');
  }
  return response.json();
}

function weatherSummary(item) {
  return {
    main: item?.weather?.[0]?.main || 'Unknown',
    description: item?.weather?.[0]?.description || 'Conditions unavailable',
    icon: item?.weather?.[0]?.icon || null
  };
}

function buildForecast(list) {
  const byDay = new Map();
  for (const item of list || []) {
    const day = new Date(item.dt * 1000).toISOString().slice(0, 10);
    const current = byDay.get(day) || {
      date: day,
      min: Infinity,
      max: -Infinity,
      rainProbability: 0,
      counts: {}
    };
    current.min = Math.min(current.min, item.main?.temp_min ?? current.min);
    current.max = Math.max(current.max, item.main?.temp_max ?? current.max);
    current.rainProbability = Math.max(current.rainProbability, item.pop || 0);
    const summary = weatherSummary(item).main;
    current.counts[summary] = (current.counts[summary] || 0) + 1;
    byDay.set(day, current);
  }
  return [...byDay.values()].slice(0, 5).map((day) => ({
    date: day.date,
    minTemp: Number.isFinite(day.min) ? Math.round(day.min) : null,
    maxTemp: Number.isFinite(day.max) ? Math.round(day.max) : null,
    rainProbability: Math.round(day.rainProbability * 100),
    condition: Object.entries(day.counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown'
  }));
}

export function unavailableWeather(reason) {
  return {
    live: false,
    status: 'unavailable',
    reason,
    current: null,
    forecast: [],
    alerts: { available: false, reason: 'No configured alert-capable weather provider.' },
    advisory: ['Live weather is unavailable. Check local conditions before travelling.']
  };
}

async function alertsFor(lat, lon) {
  if (!env.openWeatherOneCallEnabled) {
    return { available: false, reason: 'Severe-weather alerts need an alert-capable provider plan.' };
  }
  try {
    const url = `${BASE}/onecall?lat=${lat}&lon=${lon}&exclude=minutely,hourly,daily&appid=${env.openWeatherApiKey}&units=metric`;
    const data = await fetchJson(url);
    return {
      available: true,
      items: (data.alerts || []).map((alert) => ({
        event: alert.event,
        start: new Date(alert.start * 1000).toISOString(),
        end: new Date(alert.end * 1000).toISOString(),
        description: alert.description
      }))
    };
  } catch (error) {
    return { available: false, reason: error.message || 'Alerts could not be retrieved.' };
  }
}

export async function getWeather(lat, lon) {
  if (!env.openWeatherApiKey) {
    return unavailableWeather('OPENWEATHERMAP_API_KEY is not configured on the server.');
  }

  const [current, forecast, alerts] = await Promise.all([
    fetchJson(`${BASE}/weather?lat=${lat}&lon=${lon}&appid=${env.openWeatherApiKey}&units=metric`),
    fetchJson(`${BASE}/forecast?lat=${lat}&lon=${lon}&appid=${env.openWeatherApiKey}&units=metric&cnt=40`),
    alertsFor(lat, lon)
  ]);

  const reports = await store.listReports({ limit: 100 });
  const point = { lat, lng: lon };
  const nearby = reports.filter((report) => {
    const coords = report.location?.coordinates;
    return coords && haversineKm(point, coords) <= 3;
  });

  const advisory = [];
  const rainChance = Math.round((forecast.list?.[0]?.pop || 0) * 100);
  if (rainChance >= 50) advisory.push(`Rain chance is about ${rainChance}%. Allow extra time and check surfaces.`);
  if ((current.main?.temp ?? 20) <= 2) advisory.push('Near-freezing conditions reported. Check for ice before setting out.');
  if ((current.wind?.speed ?? 0) >= 10) advisory.push('Strong wind reported. Extra care may be needed on exposed routes.');
  if (nearby.length) {
    advisory.push(`${nearby.length} community report${nearby.length === 1 ? '' : 's'} near this location. Review their status before travelling.`);
  }
  if (!advisory.length) advisory.push('No advisory was generated from the available weather and report data. Confirm local conditions before travelling.');

  return {
    live: true,
    status: 'live',
    source: 'OpenWeatherMap',
    observedAt: new Date(current.dt * 1000).toISOString(),
    current: {
      temperature: Math.round(current.main?.temp ?? 0),
      feelsLike: Math.round(current.main?.feels_like ?? 0),
      humidity: current.main?.humidity ?? null,
      windSpeed: current.wind?.speed ?? null,
      rainProbability: rainChance,
      ...weatherSummary(current),
      location: current.name || ''
    },
    forecast: buildForecast(forecast.list),
    alerts,
    advisory,
    nearbyReportCount: nearby.length
  };
}
