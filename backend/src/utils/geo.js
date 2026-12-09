/**
 * Validation et calculs GeoJSON.
 * Le cahier des charges impose le format Point avec les coordonnées
 * dans l'ordre [longitude, latitude].
 */

function validerPoint(point) {
  if (!point || typeof point !== 'object') return 'La position est obligatoire.';
  if (point.type !== 'Point') return 'Le type de géométrie doit être "Point".';
  if (!Array.isArray(point.coordinates) || point.coordinates.length !== 2) {
    return 'Les coordonnées doivent contenir exactement [longitude, latitude].';
  }
  const [lon, lat] = point.coordinates;
  if (typeof lon !== 'number' || typeof lat !== 'number' || Number.isNaN(lon) || Number.isNaN(lat)) {
    return 'Les coordonnées doivent être des nombres.';
  }
  if (lon < -180 || lon > 180) return 'La longitude doit être entre -180 et 180.';
  if (lat < -90 || lat > 90) return 'La latitude doit être entre -90 et 90.';
  return null;
}

function normaliserPoint(point) {
  return { type: 'Point', coordinates: [point.coordinates[0], point.coordinates[1]] };
}

/** Distance à vol d'oiseau en kilomètres (formule de Haversine). */
function distanceKm(a, b) {
  const R = 6371; // rayon terrestre en km
  const toRad = (d) => (d * Math.PI) / 180;
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

module.exports = { validerPoint, normaliserPoint, distanceKm };
