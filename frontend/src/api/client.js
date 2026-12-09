// Base de l'API.
// - En développement local : '/api' (le proxy Vite relaie vers le backend, port 5000).
// - En production (frontend déployé, ex. Render) : VITE_API_URL contient
//   l'URL complète de l'API, ex. https://geoassist-backend.onrender.com/api
const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

function getToken() {
  return localStorage.getItem('geoassist_token');
}

/** Appels à l'API avec le JWT ; lève une erreur avec le message du serveur. */
export async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token || getToken() ? { Authorization: `Bearer ${token || getToken()}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const erreur = new Error(data.erreur || `Erreur ${res.status}`);
    erreur.status = res.status;
    throw erreur;
  }
  return data;
}

/** Libellés français des statuts du cycle de vie. */
export const LIBELLES_STATUT = {
  a_prendre: 'À prendre en charge',
  affectee: 'Affectée',
  en_cours: 'En cours',
  terminee: 'Terminée',
};

export function formaterDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
