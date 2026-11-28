import { z } from 'zod';
import { env } from '../../config/env.js';
import { serviceUnavailable } from '../../lib/HttpError.js';
import { haversineKm } from '../../lib/geo.js';
import { store } from '../../repositories/store.js';

const pointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180)
});

const placeSchema = z.union([pointSchema, z.string().trim().min(2).max(200)]);

export const directionsSchema = z.object({
  origin: placeSchema,
  destination: placeSchema,
  preferences: z.object({
    wheelchairAccessible: z.boolean().optional(),
    avoidStairs: z.boolean().optional(),
    avoidBrokenFootpaths: z.boolean().optional(),
    preferAccessibleCrossings: z.boolean().optional(),
    pedestrianFriendly: z.boolean().optional()
  }).optional().default({})
});

export const geocodeSchema = z.object({
  address: z.string().trim().min(2).max(200)
});

const asPlace = (place) =>
  typeof place === 'string' ? place : `${place.lat},${place.lng}`;

async function googleJson(url) {
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  } catch {
    throw serviceUnavailable('The map provider is unavailable right now.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.status === 'REQUEST_DENIED' || data.status === 'INVALID_REQUEST') {
    console.warn('[ClearPath] Google Maps request failed:', data.status, data.error_message || '');
    throw serviceUnavailable('Google Maps could not complete that request.');
  }
  if (data.status === 'ZERO_RESULTS') return null;
  if (data.status !== 'OK') throw serviceUnavailable('No route could be calculated right now.');
  return data;
}

function stripHtml(value = '') {
  return value.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
}

export async function getDirections(input) {
  if (!env.googleMapsApiKey) {
    throw serviceUnavailable('GOOGLE_MAPS_API_KEY is not configured on the server. Add it to .env to enable routes.');
  }

  const url = new URL('https://maps.googleapis.com/maps/api/directions/json');
  url.searchParams.set('origin', asPlace(input.origin));
  url.searchParams.set('destination', asPlace(input.destination));
  url.searchParams.set('mode', 'walking');
  url.searchParams.set('units', 'metric');
  url.searchParams.set('alternatives', 'true');
  url.searchParams.set('key', env.googleMapsApiKey);

  const data = await googleJson(url.toString());
  if (!data) return { routes: [], accessibility: accessibilitySummary(input.preferences, []) };

  const routes = (Array.isArray(data.routes) ? data.routes : []).map((route, index) => {
    const legs = Array.isArray(route.legs) ? route.legs : [];
    const steps = legs.flatMap((leg) =>
      (Array.isArray(leg.steps) ? leg.steps : []).map((step) => ({
        instruction: stripHtml(step.html_instructions),
        distance: step.distance?.text || '',
        duration: step.duration?.text || ''
      }))
    );
    const warnings = [...(route.warnings || [])];
    if (input.preferences?.avoidStairs && steps.some((step) => /stair|steps|escalator/i.test(step.instruction))) {
      warnings.push('This route includes a step that mentions stairs or steps. Google walking directions cannot guarantee stair-free routing.');
    }
    return {
      id: `route_${index}`,
      summary: route.summary || 'Walking route',
      distance: route.legs[0]?.distance?.text || '',
      duration: route.legs[0]?.duration?.text || '',
      startAddress: route.legs[0]?.start_address || '',
      endAddress: route.legs[0]?.end_address || '',
      polyline: route.overview_polyline?.points || '',
      steps,
      warnings
    };
  });

  const reports = await store.listReports({ limit: 100 });
  const points = [input.origin, input.destination].filter((place) => typeof place !== 'string');
  const nearbyReports = reports.filter((report) => {
    const coords = report.location?.coordinates;
    if (!coords) return false;
    return points.some((point) => haversineKm(point, coords) <= 1.5);
  }).map((report) => ({
    id: report.id,
    category: report.category,
    status: report.status,
    description: report.description
  }));

  return {
    routes,
    accessibility: accessibilitySummary(input.preferences, nearbyReports)
  };
}

function accessibilitySummary(preferences, nearbyReports) {
  const notes = ['Accessibility has not been verified. Do not treat this route as confirmed safe.'];
  if (preferences?.wheelchairAccessible) {
    notes.push('Wheelchair-friendly routing requires verified path and crossing data, which is not yet available.');
  }
  if (preferences?.avoidBrokenFootpaths && nearbyReports.some((r) => /broken|damaged/.test(r.category))) {
    notes.push('Nearby reports mention broken or damaged surfaces.');
  }
  if (preferences?.preferAccessibleCrossings && nearbyReports.some((r) => r.category === 'unsafe_crossing')) {
    notes.push('A nearby report mentions an unsafe crossing.');
  }
  return {
    verified: false,
    label: 'Not verified',
    nearbyReports,
    notes
  };
}

export async function geocodeAddress(address) {
  if (!env.googleMapsApiKey) {
    throw serviceUnavailable('GOOGLE_MAPS_API_KEY is not configured on the server.');
  }
  const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  url.searchParams.set('address', address);
  url.searchParams.set('key', env.googleMapsApiKey);
  const data = await googleJson(url.toString());
  const first = Array.isArray(data?.results) ? data.results[0] : null;
  if (!data || !first?.geometry?.location) return null;
  return {
    formattedAddress: first.formatted_address || address,
    location: {
      lat: first.geometry.location.lat,
      lng: first.geometry.location.lng
    }
  };
}
