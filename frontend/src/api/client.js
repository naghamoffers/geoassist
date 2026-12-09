// Base de l'API.
// - En développement local : '/api' (le proxy Vite relaie vers le backend, port 5000).
// - En production (frontend déployé, ex. Vercel) : VITE_API_URL contient
//   l'URL complète de l'API, ex. https://geoassist-backend.vercel.app/api
const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

function getToken() {
  return localStorage.getItem('geoassist_token');
}

async function appelUnique(path, { method, body, token }) {
  const jeton = token || getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}),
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

/**
 * Appels à l'API avec le JWT ; lève une erreur avec le message du serveur.
 * Un GET qui reçoit 401 est réessayé une fois après une courte pause :
 * cela couvre la course au démarrage (session en cours de restauration
 * ou jeton fraîchement enregistré) qui affichait « Session absente ».
 */
export async function api(path, { method = 'GET', body, token } = {}) {
  try {
    return await appelUnique(path, { method, body, token });
  } catch (err) {
    if (method === 'GET' && err.status === 401 && getToken()) {
      await new Promise((resoudre) => setTimeout(resoudre, 450));
      return appelUnique(path, { method, body, token });
    }
    throw err;
  }
}

/** Libellés français des statuts (compatibilité ; l'UI utilise t('statut.…')). */
export const LIBELLES_STATUT = {
  a_prendre: 'À prendre en charge',
  affectee: 'Affectée',
  en_cours: 'En cours',
  terminee: 'Terminée',
};

export function formaterDate(iso, langue = 'fr') {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(langue === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
