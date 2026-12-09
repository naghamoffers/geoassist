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

/**
 * Date puis heure, même ordre dans les deux langues (09/12/2026 à 16:41).
 * Le bloc est isolé bidi (LRI…PDI) pour ne pas se retourner dans une
 * phrase arabe.
 */
export function formaterDate(iso, langue = 'fr') {
  if (!iso) return '—';
  const d = new Date(iso);
  const deux = (n) => String(n).padStart(2, '0');
  const date = `${deux(d.getDate())}/${deux(d.getMonth() + 1)}/${d.getFullYear()}`;
  const heure = `${deux(d.getHours())}:${deux(d.getMinutes())}`;
  const texte = langue === 'ar' ? `${date} · ${heure}` : `${date} à ${heure}`;
  return `\u2066${texte}\u2069`;
}
