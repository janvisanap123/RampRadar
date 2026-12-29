import exifr from 'exifr';

/**
 * Validates latitude & longitude bounds. Never invents coordinates.
 */
export function isValidCoordinatePair(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Optional secondary EXIF GPS metadata extraction.
 * Returns null gracefully when an image has no GPS metadata.
 */
export async function extractExifGps(buffer) {
  try {
    const gps = await exifr.gps(buffer);
    if (gps && isValidCoordinatePair(gps.latitude, gps.longitude)) {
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

/**
 * Checks whether coordinates fall inside the college's configured bounding box.
 * Returns null when the college has not configured boundary data yet.
 */
export function checkCampusBoundary(boundary, lat, lng) {
  if (
    !boundary ||
    !isValidCoordinatePair(boundary.minLat, boundary.minLng) ||
    !isValidCoordinatePair(boundary.maxLat, boundary.maxLng)
  ) {
    return null;
  }
  if (!isValidCoordinatePair(lat, lng)) return null;
  return (
    lat >= boundary.minLat &&
    lat <= boundary.maxLat &&
    lng >= boundary.minLng &&
    lng <= boundary.maxLng
  );
}

/**
 * Calculates distance in meters between two GPS points (Haversine formula).
 */
export function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}
