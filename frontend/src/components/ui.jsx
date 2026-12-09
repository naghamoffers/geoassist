import {
  createContext, useCallback, useContext, useEffect, useRef, useState,
} from 'react';
import { useLangue } from '../i18n';

/* ============================================================
   Icônes SVG (style trait, dessinées à la main — aucun emoji)
   ============================================================ */
const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const Icone = {
  epingle: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" />
    </svg>
  ),
  batiment: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <rect x="4" y="3" width="16" height="18" rx="1.5" />
      <path d="M9 21v-4h6v4M8 7h2m4 0h2M8 11h2m4 0h2" />
    </svg>
  ),
  cle: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7Z" />
    </svg>
  ),
  liste: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
    </svg>
  ),
  graphique: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="M4 20V10m6 10V4m6 16v-8m4 8H2" />
    </svg>
  ),
  radar: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="2" />
      <path d="M12 12 19 5M16.2 7.8a6 6 0 1 0 0 8.4M19 5a10 10 0 1 0 0 14" />
    </svg>
  ),
  mission: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4a3 3 0 0 1 6 0M9 13l2 2 4-4" />
    </svg>
  ),
  navigation: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="m21 3-9.5 18-2.3-7.2L2 11.5 21 3Z" /><path d="M9.2 13.8 21 3" />
    </svg>
  ),
  coche: (t = 18) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
  ),
  cocheCercle: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9.5" /><path d="m8.5 12.2 2.4 2.4 4.6-5" />
    </svg>
  ),
  horloge: (t = 18) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9.5" /><path d="M12 7v5l3.5 2" />
    </svg>
  ),
  lecture: (t = 18) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="M7 4.5v15l13-7.5-13-7.5Z" />
    </svg>
  ),
  drapeau: (t = 18) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="M5 21V4m0 1h13l-2.5 3.5L18 12H5" />
    </svg>
  ),
  plus: (t = 18) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
  ),
  crayon: (t = 16) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="M17 3.5a2.8 2.8 0 1 1 4 4L8 20.5l-5 1.2L4.2 16.7 17 3.5Z" />
    </svg>
  ),
  envoi: (t = 18) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="m21 3-9.5 18-2.3-7.2L2 11.5 21 3Z" /><path d="M9.2 13.8 21 3" />
    </svg>
  ),
  flecheRetour: (t = 18) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24"><path d="M19 12H5m6-7-7 7 7 7" /></svg>
  ),
  deconnexion: (t = 19) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3m7 14 5-5-5-5m5 5H9" />
    </svg>
  ),
  alerte: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="M12 3 2.5 20h19L12 3Zm0 7v4m0 3.2v.01" />
    </svg>
  ),
  info: (t = 17) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9.5" /><path d="M12 11v5.5m0-9.7v.01" />
    </svg>
  ),
  enveloppe: (t = 19) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" />
    </svg>
  ),
  cadenas: (t = 19) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  ),
  recherche: (t = 18) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="7" /><path d="m20.5 20.5-4.6-4.6" />
    </svg>
  ),
  calendrier: (t = 16) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M3.5 10h17M8 3v4m8-4v4" />
    </svg>
  ),
  personne: (t = 16) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c1.4-3.4 4.2-5 7.5-5s6.1 1.6 7.5 5" />
    </svg>
  ),
  main: (t = 20) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24">
      <path d="M8 11.5V5a1.8 1.8 0 0 1 3.6 0v5m0-6.5a1.8 1.8 0 0 1 3.6 0V10m0-5a1.8 1.8 0 0 1 3.6 0v7c0 5-3 9-8.3 9S4 17.5 3.2 13.6L2 9.5c-.3-1.5 1.7-2.4 2.8-1.3L8 11.5" />
    </svg>
  ),
  croix: (t = 15) => (
    <svg {...base} width={t} height={t} viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>
  ),
};

/** Initiales pour les avatars (ex. « Sara Benali » → SB). */
export function initiales(nom) {
  if (!nom) return '?';
  return nom.split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0].toUpperCase()).join('');
}

/** Badge de statut avec point coloré animé. */
export function BadgeStatut({ statut }) {
  const { t } = useLangue();
  const libelle = t(`statut.${statut}`);
  return (
    <span className={`badge badge-${statut}`}>
      <span className="point" />
      {libelle.startsWith('statut.') ? statut : libelle}
    </span>
  );
}

/** Compteur animé (respecte prefers-reduced-motion). null = pas encore chargé → « — ». */
export function CompteurAnime({ valeur, duree = 900 }) {
  const [affiche, setAffiche] = useState(0);
  const precedent = useRef(0);
  useEffect(() => {
    if (typeof valeur !== 'number') return undefined;
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduit) {
      setAffiche(valeur);
      precedent.current = valeur;
      return undefined;
    }
    const depart = precedent.current;
    const debut = performance.now();
    let raf;
    const pas = (t) => {
      const p = Math.min(1, (t - debut) / duree);
      const doux = 1 - Math.pow(1 - p, 3);
      setAffiche(Math.round(depart + (valeur - depart) * doux));
      if (p < 1) raf = requestAnimationFrame(pas);
      else precedent.current = valeur;
    };
    raf = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(raf);
  }, [valeur, duree]);
  if (typeof valeur !== 'number') return <span className="compteur-attente">—</span>;
  return <>{affiche}</>;
}

/** Squelettes de chargement (cartes fantômes miroitantes). */
export function Squelettes({ nombre = 3 }) {
  const { t } = useLangue();
  return (
    <div aria-label={t('commun.chargement')} role="status">
      {Array.from({ length: nombre }).map((_, i) => (
        <div className="squelette" key={i}>
          <div className="barre" style={{ width: '46%' }} />
          <div className="barre" style={{ width: '78%' }} />
          <div className="barre" style={{ width: '34%' }} />
        </div>
      ))}
    </div>
  );
}

/** État vide accueillant : icône flottante, message, action. */
export function EtatVide({ icone, titre, texte, action, vert = false }) {
  return (
    <div className={`etat-vide ${vert ? 'vert' : ''}`}>
      <div className="icone-vide">{icone}</div>
      <h3>{titre}</h3>
      <p>{texte}</p>
      {action}
    </div>
  );
}

/* ============================================================
   Toasts de confirmation
   ============================================================ */
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const { t } = useLangue();
  const [toasts, setToasts] = useState([]);
  const compteur = useRef(0);

  const fermer = useCallback((id) => {
    setToasts((liste) => liste.map((t) => (t.id === id ? { ...t, sort: true } : t)));
    setTimeout(() => setToasts((liste) => liste.filter((t) => t.id !== id)), 340);
  }, []);

  const pousser = useCallback(
    (message, type = 'succes') => {
      compteur.current += 1;
      const id = compteur.current;
      setToasts((liste) => [...liste.slice(-2), { id, message, type }]);
      setTimeout(() => fermer(id), 4200);
    },
    [fermer]
  );

  const valeur = {
    succes: useCallback((m) => pousser(m, 'succes'), [pousser]),
    erreur: useCallback((m) => pousser(m, 'erreur'), [pousser]),
  };

  return (
    <ToastContext.Provider value={valeur}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type === 'erreur' ? 'erreur-toast' : ''} ${toast.sort ? 'sort' : ''}`}>
            <span className="icone-toast">
              {toast.type === 'erreur' ? Icone.alerte(16) : Icone.coche(15)}
            </span>
            <span>{toast.message}</span>
            <button type="button" className="fermer-toast" aria-label={t('commun.fermer')} onClick={() => fermer(toast.id)}>
              {Icone.croix(14)}
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

/* ============================================================
   Fenêtre de confirmation animée (remplace window.confirm)
   ============================================================ */
export function ModaleConfirmation({
  ouverte, titre, texte, libelleConfirmer, vert = false,
  enCours = false, onConfirmer, onAnnuler,
}) {
  const { t } = useLangue();
  useEffect(() => {
    if (!ouverte) return undefined;
    const touche = (e) => { if (e.key === 'Escape') onAnnuler(); };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [ouverte, onAnnuler]);

  if (!ouverte) return null;
  return (
    <div className="voile-modale" onClick={onAnnuler} role="presentation">
      <div
        className="modale"
        role="alertdialog"
        aria-modal="true"
        aria-label={titre}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`icone-modale ${vert ? 'vert' : ''}`}>{Icone.main(30)}</div>
        <h2>{titre}</h2>
        <p>{texte}</p>
        <div className="actions">
          <button type="button" className="btn secondaire" onClick={onAnnuler} disabled={enCours}>
            {t('commun.annuler')}
          </button>
          <button
            type="button"
            className={`btn ${vert ? 'vert' : ''}`}
            onClick={onConfirmer}
            disabled={enCours}
            autoFocus
          >
            {enCours ? <span className="spinner" /> : null}
            {libelleConfirmer || t('commun.confirmer')}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Nombre formaté selon la langue (virgule décimale en FR comme en AR-MA) :
 * distances, délais, coordonnées — un seul format partout.
 */
export function formaterNombre(valeur, langue = 'fr', decimalesMax = 2, decimalesMin = 0) {
  if (valeur === null || valeur === undefined || Number.isNaN(Number(valeur))) return '—';
  return new Intl.NumberFormat(langue === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR', {
    minimumFractionDigits: decimalesMin,
    maximumFractionDigits: decimalesMax,
  }).format(Number(valeur));
}

/** Distance en km formatée selon la langue (9.35 → 9,35). */
export function formaterDistance(km, langue = 'fr') {
  return formaterNombre(km, langue, 2);
}

/**
 * Isole une donnée stockée (nom, adresse, titre en script latin) dans le
 * texte RTL pour éviter les sauts bidi (numéro d'adresse déplacé, etc.).
 */
export function Isole({ children }) {
  return <bdi className="bidi-isole">{children}</bdi>;
}
