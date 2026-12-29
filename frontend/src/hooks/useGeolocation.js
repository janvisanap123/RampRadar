import { useCallback, useState } from 'react';
import exifr from 'exifr';

/**
 * Browser Geolocation hook — single permission-gated capture (NO continuous tracking).
 * Never fabricates coordinates. Handles all common failure modes cleanly.
 */
export function useGeolocation() {
  const [location, setLocation] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [error, setError] = useState('');

  const captureLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('error');
      setError('Your browser does not support GPS geolocation. Please enter or pick a location manually.');
      return;
    }

    setStatus('loading');
    setError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const captured = {
          latitude: Number(latitude.toFixed(7)),
          longitude: Number(longitude.toFixed(7)),
          accuracy: Math.round(accuracy),
          timestamp: new Date(position.timestamp).toISOString(),
          isInaccurate: accuracy > 100,
        };
        setLocation(captured);
        setStatus('success');
      },
      (geoErr) => {
        setStatus('error');
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setError('Location permission was denied. You can retry or place the pin / enter location details manually.');
        } else if (geoErr.code === geoErr.POSITION_UNAVAILABLE) {
          setError('Device location is currently unavailable. Please retry outdoors or set location manually.');
        } else if (geoErr.code === geoErr.TIMEOUT) {
          setError('Location request timed out. Please retry or enter your location manually.');
        } else {
          setError('Could not detect your location. Please retry or choose a location manually.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      },
    );
  }, []);

  const clearLocation = useCallback(() => {
    setLocation(null);
    setStatus('idle');
    setError('');
  }, []);

  return { location, status, error, captureLocation, clearLocation };
}

/**
 * Optional secondary photo EXIF GPS metadata extraction.
 * Returns null gracefully when photos contain no GPS tags.
 */
export async function readPhotoExifGps(file) {
  if (!file) return null;
  try {
    const gps = await exifr.gps(file);
    if (
      gps &&
      Number.isFinite(gps.latitude) &&
      Number.isFinite(gps.longitude) &&
      gps.latitude >= -90 &&
      gps.latitude <= 90 &&
      gps.longitude >= -180 &&
      gps.longitude <= 180
    ) {
      return {
        latitude: Number(gps.latitude.toFixed(7)),
        longitude: Number(gps.longitude.toFixed(7)),
      };
    }
    return null;
  } catch {
    return null;
  }
}
