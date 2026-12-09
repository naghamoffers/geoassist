import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

/** Session utilisateur (JWT en localStorage, profil chargé au démarrage). */
export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    const tokenAuDemarrage = localStorage.getItem('geoassist_token');
    if (!tokenAuDemarrage) {
      setChargement(false);
      return;
    }
    // Course possible : l'utilisateur se (re)connecte pendant que cet appel
    // est en vol (backend froid). Si le jeton a changé entre-temps, la
    // réponse concerne l'ancienne session : elle ne doit ni écraser le
    // nouvel utilisateur ni supprimer le nouveau jeton — c'était la cause
    // du message « Session absente » au premier changement d'onglet.
    const jetonInchange = () =>
      localStorage.getItem('geoassist_token') === tokenAuDemarrage;
    api('/auth/me', { token: tokenAuDemarrage })
      .then(({ utilisateur: u }) => {
        if (jetonInchange()) setUtilisateur(u);
      })
      .catch(() => {
        if (jetonInchange()) localStorage.removeItem('geoassist_token');
      })
      .finally(() => setChargement(false));
  }, []);

  const connecter = useCallback(async (email, motDePasse) => {
    const { token, utilisateur: u } = await api('/auth/login', {
      method: 'POST',
      body: { email, motDePasse },
    });
    localStorage.setItem('geoassist_token', token);
    setUtilisateur(u);
    setChargement(false);
    return u;
  }, []);

  const deconnecter = useCallback(() => {
    localStorage.removeItem('geoassist_token');
    setUtilisateur(null);
  }, []);

  const valeur = useMemo(
    () => ({ utilisateur, chargement, connecter, deconnecter }),
    [utilisateur, chargement, connecter, deconnecter]
  );
  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
