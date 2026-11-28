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

type GoogleBounds = {
  extend: (point: Coordinates) => void;
  isEmpty: () => boolean;
};

type GoogleOverlay = { setMap: (map: GoogleMap | null) => void };
type GoogleListener = { remove: () => void };

type GoogleMapsSdk = {
  Map: new (element: HTMLElement, options: {
    center: Coordinates;
    zoom: number;
    disableDefaultUI?: boolean;
  }) => GoogleMap;
  Marker: new (options: { map: GoogleMap; position: Coordinates; title?: string; icon?: string }) => GoogleOverlay;
  Polyline: new (options: {
    map: GoogleMap;
    path: Coordinates[];
    strokeColor: string;
    strokeOpacity: number;
    strokeWeight: number;
  }) => GoogleOverlay;
  LatLngBounds: new () => GoogleBounds;
  InfoWindow: new (options: { content: string }) => { open: (map: GoogleMap, marker: GoogleOverlay) => void };
  event: {
    addListener: (marker: GoogleOverlay, event: string, handler: () => void) => GoogleListener;
  };
};

declare global {
  interface Window { google?: { maps: GoogleMapsSdk } }
}

// A rejected script promise must not permanently disable the map after a
// temporary network failure, so the loader is reset when loading fails.
let loader: Promise<void> | null = null;

function loadGoogleMaps(key: string) {
  if (window.google?.maps) return Promise.resolve();
  if (!loader) {
    loader = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Google Maps could not be loaded. Check the browser key and your connection.'));
      document.head.appendChild(script);
    }).catch((error: unknown) => {
      loader = null;
      throw error;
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
  const overlaysRef = useRef<GoogleOverlay[]>([]);
  const listenersRef = useRef<GoogleListener[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [retry, setRetry] = useState(0);

  const key = config?.integrations.googleMaps.browserKey;
  const fallbackCenter = destination || userLocation || center || reports.find((r) => r.location.coordinates)?.location.coordinates;
  const fallbackLat = fallbackCenter?.lat;
  const fallbackLng = fallbackCenter?.lng;

  // Create the map once per configuration. Overlays are managed separately so
  // route selection never leaks a second map instance or stale listeners.
  useEffect(() => {
    if (!key || !online || !containerRef.current) return;
    let cancelled = false;
    setLoadError(null);
    setMapReady(false);

    loadGoogleMaps(key)
      .then(() => {
        if (cancelled || !containerRef.current || !window.google?.maps) return;
        const maps = window.google.maps;
        mapRef.current = new maps.Map(containerRef.current, {
          center: fallbackCenter || { lat: 20, lng: 0 },
          zoom: fallbackCenter ? 13 : 2,
          disableDefaultUI: false
        });
        setMapReady(true);
      })
      .catch((error: Error) => {
        if (!cancelled) setLoadError(error.message);
      });

    return () => {
      cancelled = true;
      listenersRef.current.forEach((listener) => listener.remove());
      overlaysRef.current.forEach((overlay) => overlay.setMap(null));
      listenersRef.current = [];
      overlaysRef.current = [];
      if (containerRef.current) containerRef.current.replaceChildren();
      mapRef.current = null;
      setMapReady(false);
    };
    // fallbackLat/Lng are used only for the initial centre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, online, retry]);

  useEffect(() => {
    const map = mapRef.current;
    const maps = window.google?.maps;
    if (!mapReady || !map || !maps) return;

    listenersRef.current.forEach((listener) => listener.remove());
    overlaysRef.current.forEach((overlay) => overlay.setMap(null));
    listenersRef.current = [];
    overlaysRef.current = [];

    const bounds = new maps.LatLngBounds();
    const addMarker = (position: Coordinates, title: string, content: string) => {
      const marker = new maps.Marker({ map, position, title });
      overlaysRef.current.push(marker);
      const listener = maps.event.addListener(marker, 'click', () => {
        new maps.InfoWindow({ content }).open(map, marker);
      });
      listenersRef.current.push(listener);
      bounds.extend(position);
    };

    if (userLocation) addMarker(userLocation, 'Your current location', 'Your current location (browser GPS)');
    if (destination) {
      addMarker(destination, destinationLabel || 'Destination', escapeHtml(destinationLabel || 'Destination'));
    }
    reports.forEach((report) => {
      const point = report.location?.coordinates;
      if (!point) return;
      addMarker(
        point,
        report.description.slice(0, 80),
        `<strong>${escapeHtml(report.category.replaceAll('_', ' '))}</strong><br>${escapeHtml(report.status)}: ${escapeHtml(report.description.slice(0, 160))}`
      );
    });

    if (polyline) {
      const path = decodePolyline(polyline);
      if (path.length) {
        overlaysRef.current.push(new maps.Polyline({
          map,
          path,
          strokeColor: '#0d9488',
          strokeOpacity: 0.9,
          strokeWeight: 5
        }));
        path.forEach((point) => bounds.extend(point));
      }
    }

    if (!bounds.isEmpty()) map.fitBounds(bounds);
    else if (fallbackLat !== undefined && fallbackLng !== undefined) {
      map.setCenter({ lat: fallbackLat, lng: fallbackLng });
    }
  }, [mapReady, polyline, reports, userLocation, destination, destinationLabel, fallbackLat, fallbackLng]);

  if (!online) {
    return (
      <StatePanel
        kind="info"
        title="Map is unavailable offline"
        description="Live map tiles and route data require an internet connection. Nothing on this screen represents a current journey."
      />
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
    return (
      <StatePanel
        kind="error"
        title="Map could not be loaded"
        description={loadError}
        action={<button className="btn btn-primary btn-sm" onClick={() => setRetry((value) => value + 1)}>Try again</button>}
      />
    );
  }

  const markerLabels = [
    ...(userLocation ? ['Your current location'] : []),
    ...(destination ? [destinationLabel || 'Destination'] : []),
    ...reports.filter((report) => report.location?.coordinates).map((report) => `${report.category.replaceAll('_', ' ')}: ${report.description.slice(0, 90)}`)
  ];

  return (
    <div className="map-wrap">
      <div ref={containerRef} className="google-map" style={{ height }} role="region" aria-label="Interactive Google Map" />
      <p className="map-caption"><MapPinned size={14} /> Map data © Google. Markers reflect available reports and your browser location only.</p>
      <div className="list" aria-label="Text alternative for map markers">
        {markerLabels.length === 0 ? (
          <p className="muted small">No markers are currently available.</p>
        ) : markerLabels.map((label, index) => (
          <div className="list-item" key={`${label}-${index}`}><span>{label}</span></div>
        ))}
      </div>
    </div>
  );
}
