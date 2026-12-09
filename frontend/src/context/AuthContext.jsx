import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

/** Session utilisateur (JWT en localStorage, profil chargé au démarrage). */
export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('geoassist_token');
    if (!token) {
      setChargement(false);
      return;
    }
    api('/auth/me')
      .then(({ utilisateur: u }) => setUtilisateur(u))
      .catch(() => localStorage.removeItem('geoassist_token'))
      .finally(() => setChargement(false));
  }, []);

  const connecter = useCallback(async (email, motDePasse) => {
    const { token, utilisateur: u } = await api('/auth/login', {
      method: 'POST',
      body: { email, motDePasse },
    });
    localStorage.setItem('geoassist_token', token);
    setUtilisateur(u);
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
