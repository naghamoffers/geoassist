import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useLangue } from '../i18n';

/** Épingle animée (divIcon) — variantes : bleu (défaut), vert, ambre. */
function iconePin(variante = '') {
  return L.divIcon({
    className: 'pin-carte',
    html:
      `<div class="pin-corps ${variante}">` +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>',
    iconSize: [34, 34],
    iconAnchor: [17, 32],
    popupAnchor: [0, -30],
  });
}

const iconeTechnicien = L.divIcon({
  className: 'point-technicien',
  html: '<div class="noyau"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

/** Clic sur la carte : sélection manuelle d'une position géographique. */
function ClicCarte({ onPick }) {
  useMapEvents({
    click(e) {
      if (onPick) onPick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

/** Recentrage de la carte quand le centre change. */
function Recentrer({ centre }) {
  const carte = useMap();
  useEffect(() => {
    if (centre) carte.setView(centre, carte.getZoom());
  }, [centre, carte]);
  return null;
}

/**
 * Carte Leaflet : marqueurs des sites / interventions, position du technicien,
 * sélection manuelle d'un point par clic.
 * Les coordonnées GeoJSON sont [longitude, latitude] ; Leaflet attend [latitude, longitude].
 */
export default function GeoMap({
  centre = [32.25, -8.53],
  zoom = 12,
  marqueurs = [],
  positionTechnicien = null,
  selection = null,
  onPick = null,
  hauteur = 380,
}) {
  const { t } = useLangue();
  return (
    <div className="carte" style={{ height: hauteur }} dir="ltr">
      <MapContainer center={centre} zoom={zoom} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recentrer centre={centre} />
        <ClicCarte onPick={onPick} />
        {marqueurs.map((m) => (
          <Marker key={m.id} position={m.position} icon={iconePin(m.variante)}>
            {m.popup ? <Popup>{m.popup}</Popup> : null}
          </Marker>
        ))}
        {positionTechnicien ? (
          <Marker position={positionTechnicien} icon={iconeTechnicien}>
            <Popup>{t('carte.maPosition')}</Popup>
          </Marker>
        ) : null}
        {selection ? (
          <Marker position={selection} icon={iconePin('vert')}>
            <Popup>{t('carte.positionSelectionnee')}</Popup>
          </Marker>
        ) : null}
      </MapContainer>
      {onPick ? (
        <p className="aide-carte">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" />
          </svg>
          {t('carte.cliquez')}
        </p>
      ) : null}
    </div>
  );
}
