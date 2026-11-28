import { useEffect, useRef, useState } from 'react';
import { ExternalLink, MapPinned } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { decodePolyline, googleMapsUrl } from '../lib/geo';
import type { Coordinates, Report } from '../types';
import { StatePanel } from './ui';

type MapPanelProps = {
  center?: Coordinates | null;
  userLocation?: Coordinates | null;
  destination?: Coordinates | null;
  polyline?: string;
  reports?: Report[];
  destinationLabel?: string;
  height?: number;
};

type GoogleMap = {
  setCenter: (center: Coordinates) => void;
  setZoom: (zoom: number) => void;
  fitBounds: (bounds: GoogleBounds) => void;
};

type GoogleBounds = { extend: (point: Coordinates) => void };

type GoogleMapsSdk = {
  Map: new (element: HTMLElement, options: { center: Coordinates; zoom: number; disableDefaultUI?: boolean }) => GoogleMap;
  Marker: new (options: { map: GoogleMap; position: Coordinates; title?: string; icon?: string }) => unknown;
  Polyline: new (options: { map: GoogleMap; path: Coordinates[]; strokeColor: string; strokeOpacity: number; strokeWeight: number }) => unknown;
  LatLngBounds: new () => GoogleBounds;
  InfoWindow: new (options: { content: string }) => { open: (map: GoogleMap, marker: unknown) => void };
  event: { addListener: (marker: unknown, event: string, handler: () => void) => void };
};

declare global {
  interface Window { google?: { maps: GoogleMapsSdk } }
}

let loader: Promise<void> | null = null;

function loadGoogleMaps(key: string) {
  if (window.google?.maps) return Promise.resolve();
  if (!loader) {
    loader = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Google Maps could not be loaded.'));
      document.head.appendChild(script);
    });
  }
  return loader;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char] || char));

export function MapPanel({
  center,
  userLocation,
  destination,
  polyline,
  reports = [],
  destinationLabel,
  height = 380
}: MapPanelProps) {
  const { config, online } = useApp();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<GoogleMap | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const key = config?.integrations.googleMaps.browserKey;
  const fallbackCenter = destination || userLocation || center || reports.find((r) => r.location.coordinates)?.location.coordinates;

  useEffect(() => {
    if (!key || !online || !containerRef.current) return;
    let cancelled = false;
    loadGoogleMaps(key)
      .then(() => {
        if (cancelled || !containerRef.current || !window.google) return;
        const maps = window.google.maps;
        const map = new maps.Map(containerRef.current, {
          center: fallbackCenter || { lat: 20, lng: 0 },
          zoom: fallbackCenter ? 13 : 2,
          disableDefaultUI: false
        });
        mapRef.current = map;
        const bounds = new maps.LatLngBounds();

        if (userLocation) {
          const marker = new maps.Marker({ map, position: userLocation, title: 'Your current location' });
          maps.event.addListener(marker, 'click', () => new maps.InfoWindow({ content: 'Your current location (browser GPS)' }).open(map, marker));
          bounds.extend(userLocation);
        }
        if (destination) {
          const marker = new maps.Marker({ map, position: destination, title: destinationLabel || 'Destination' });
          maps.event.addListener(marker, 'click', () => new maps.InfoWindow({ content: escapeHtml(destinationLabel || 'Destination') }).open(map, marker));
          bounds.extend(destination);
        }
        reports.forEach((report) => {
          const point = report.location.coordinates;
          if (!point) return;
          const marker = new maps.Marker({ map, position: point, title: report.description.slice(0, 80) });
          maps.event.addListener(marker, 'click', () => new maps.InfoWindow({
            content: `<strong>${escapeHtml(report.category.replaceAll('_', ' '))}</strong><br>${escapeHtml(report.status)}: ${escapeHtml(report.description.slice(0, 160))}`
          }).open(map, marker));
          bounds.extend(point);
        });
        if (polyline) {
          const path = decodePolyline(polyline);
          if (path.length) {
            new maps.Polyline({ map, path, strokeColor: '#0d9488', strokeOpacity: 0.9, strokeWeight: 5 });
            path.forEach((point) => bounds.extend(point));
          }
        }
        if (userLocation || destination || reports.length || polyline) map.fitBounds(bounds);
      })
      .catch((error: Error) => setLoadError(error.message));

    return () => { cancelled = true; };
  }, [key, online, fallbackCenter?.lat, fallbackCenter?.lng, polyline, reports.length, destinationLabel]);

  if (!online) {
    return (
      <StatePanel kind="info" title="Map is unavailable offline" description="Live map tiles and route data require an internet connection. Nothing on this screen represents a current journey." />
    );
  }

  if (!key) {
    return (
      <StatePanel
        kind="info"
        title="Google Maps browser key is not configured"
        description="Add GOOGLE_MAPS_BROWSER_KEY to the server .env file with an HTTP-referrer-restricted key. The server key is never sent to the browser."
        action={destinationLabel && (
          <a className="btn btn-primary btn-sm" href={googleMapsUrl(destinationLabel, userLocation || undefined)} target="_blank" rel="noreferrer">
            Open in Google Maps <ExternalLink size={15} />
          </a>
        )}
      />
    );
  }

  if (loadError) {
    return <StatePanel kind="error" title="Map could not be loaded" description={loadError} />;
  }

  return (
    <div className="map-wrap">
      <div ref={containerRef} className="google-map" style={{ height }} role="application" aria-label="Interactive Google Map" />
      <p className="map-caption"><MapPinned size={14} /> Map data © Google. Markers reflect available reports and your browser location only.</p>
    </div>
  );
}
