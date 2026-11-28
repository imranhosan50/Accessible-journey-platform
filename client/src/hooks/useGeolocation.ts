import { useCallback, useEffect, useRef, useState } from 'react';

export type Position = { lat: number; lng: number; accuracy: number; timestamp: number };
export type GeoStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable' | 'error';

const messageFor = (error: GeolocationPositionError): string => {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Location permission was denied. Enable location access in your browser settings to use GPS features.';
    case error.POSITION_UNAVAILABLE:
      return 'Your location is currently unavailable. Check that device location services are enabled.';
    case error.TIMEOUT:
      return 'Location request timed out. Move to an area with a clearer signal and try again.';
    default:
      return error.message || 'Location could not be determined.';
  }
};

export function useGeolocation() {
  const [status, setStatus] = useState<GeoStatus>('idle');
  const [position, setPosition] = useState<Position | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [watching, setWatching] = useState(false);
  const watchId = useRef<number | null>(null);

  const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  const applyPosition = useCallback((next: GeolocationPosition) => {
    setPosition({
      lat: next.coords.latitude,
      lng: next.coords.longitude,
      accuracy: next.coords.accuracy,
      timestamp: next.timestamp
    });
    setError(null);
    setStatus('granted');
  }, []);

  const request = useCallback(() => {
    if (!supported) {
      setStatus('unavailable');
      setError('This browser does not support the Geolocation API.');
      return;
    }
    setStatus('requesting');
    setError(null);
    navigator.geolocation.getCurrentPosition(applyPosition, (geoError) => {
      setError(messageFor(geoError));
      setStatus(geoError.code === geoError.PERMISSION_DENIED ? 'denied' : 'error');
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  }, [applyPosition, supported]);

  const startWatch = useCallback(() => {
    if (!supported || watchId.current !== null) return;
    setWatching(true);
    watchId.current = navigator.geolocation.watchPosition(applyPosition, (geoError) => {
      setError(messageFor(geoError));
      setStatus(geoError.code === geoError.PERMISSION_DENIED ? 'denied' : 'error');
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
      setWatching(false);
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 });
  }, [applyPosition, supported]);

  const stopWatch = useCallback(() => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setWatching(false);
  }, []);

  useEffect(() => () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
  }, []);

  return { supported, status, position, error, watching, request, startWatch, stopWatch };
}
