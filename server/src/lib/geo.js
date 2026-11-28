const EARTH_RADIUS_KM = 6371;

export function haversineKm(a, b) {
  if (!a || !b) return Infinity;
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function isNear(report, point, radiusKm) {
  if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng)) return false;
  const reportPoint = report.location?.coordinates;
  if (!reportPoint) return false;
  return haversineKm(point, reportPoint) <= radiusKm;
}
