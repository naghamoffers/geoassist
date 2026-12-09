import { Navigate, Route, Routes, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import ClientSpace from './pages/ClientSpace';
import TechnicienSpace from './pages/TechnicienSpace';
import InterventionDetail from './pages/InterventionDetail';
import { EtatVide, Icone, initiales } from './components/ui';
import { BoutonLangue, useLangue } from './i18n';

function RouteProtegee({ role, children }) {
  const { utilisateur, chargement } = useAuth();
  const { t } = useLangue();
  if (chargement) return <p className="chargement"><span className="spinner sombre" /> {t('commun.chargement')}</p>;
  if (!utilisateur) return <Navigate to="/connexion" replace />;
  if (role && utilisateur.role !== role) {
    return <Navigate to={utilisateur.role === 'client' ? '/client' : '/technicien'} replace />;
  }
  return children;
}

function Accueil() {
  const { utilisateur, chargement } = useAuth();
  const { t } = useLangue();
  if (chargement) return <p className="chargement"><span className="spinner sombre" /> {t('commun.chargement')}</p>;
  if (!utilisateur) return <Navigate to="/connexion" replace />;
  return <Navigate to={utilisateur.role === 'client' ? '/client' : '/technicien'} replace />;
}

/** Entrées de navigation selon le rôle (onglets des espaces). */
function entreesNav(utilisateur, t) {
  if (!utilisateur) return [];
  if (utilisateur.role === 'client') {
    return [
      { to: '/client?onglet=sites', onglet: 'sites', libelle: t('nav.mesSites'), icone: Icone.batiment(20) },
      { to: '/client?onglet=interventions', onglet: 'interventions', libelle: t('nav.mesInterventions'), icone: Icone.liste(20) },
      { to: '/client?onglet=statistiques', onglet: 'statistiques', libelle: t('nav.statistiques'), icone: Icone.graphique(20) },
    ];
  }
  return [
    { to: '/technicien?onglet=recherche', onglet: 'recherche', libelle: t('nav.demandesProches'), icone: Icone.radar(20) },
    { to: '/technicien?onglet=missions', onglet: 'missions', libelle: t('nav.mesMissions'), icone: Icone.mission(20) },
    { to: '/technicien?onglet=position', onglet: 'position', libelle: t('nav.positionDispo'), icone: Icone.navigation(20) },
  ];
}

function estActif(entree, location, utilisateur) {
  const base = utilisateur?.role === 'client' ? '/client' : '/technicien';
  if (!location.pathname.startsWith(base)) return false;
  const onglet = new URLSearchParams(location.search).get('onglet');
  const defaut = utilisateur?.role === 'client' ? 'sites' : 'recherche';
  return (onglet || defaut) === entree.onglet;
}

export default function App() {
  const { utilisateur, deconnecter } = useAuth();
  const { t } = useLangue();
  const naviguer = useNavigate();
  const location = useLocation();

  const quitter = () => {
    deconnecter();
    naviguer('/connexion');
  };

  const vert = utilisateur?.role === 'technicien';
  const nav = entreesNav(utilisateur, t);

  const routes = (
    <Routes>
      <Route path="/connexion" element={<Login />} />
      <Route path="/" element={<Accueil />} />
      <Route
        path="/client/*"
        element={
          <RouteProtegee role="client">
            <ClientSpace />
          </RouteProtegee>
        }
      />
      <Route
        path="/technicien/*"
        element={
          <RouteProtegee role="technicien">
            <TechnicienSpace />
          </RouteProtegee>
        }
      />
      <Route
        path="/interventions/:id"
        element={
          <RouteProtegee>
            <InterventionDetail />
          </RouteProtegee>
        }
      />
      <Route
        path="*"
        element={
          <EtatVide
            icone={Icone.recherche(34)}
            titre={t('page.introuvableTitre')}
            texte={t('page.introuvableTexte')}
            action={
              <Link to="/" className="btn">
                {t('page.retourAccueil')}
              </Link>
            }
          />
        }
      />
    </Routes>
  );

  /* Page de connexion : plein écran, sans coquille. */
  if (!utilisateur && location.pathname === '/connexion') {
    return (
      <>
        <div className="fond-decor" />
        <BoutonLangue className="flottante" />
        {routes}
      </>
    );
  }

  return (
    <div className="app">
      <div className="fond-decor" />

      {/* Barre latérale (ordinateur) */}
      <aside className="sidebar">
        <Link to="/" className="marque" style={{ textDecoration: 'none' }}>
          <span className="marque-icone">{Icone.epingle(24)}</span>
          <span>
            <span className="marque-nom">GeoAssist</span>
            <br />
            <span className="marque-slogan">{t('marque.slogan')}</span>
          </span>
        </Link>
        {utilisateur ? (
          <>
            <nav className="nav" aria-label={t('nav.principale')}>
              <span className="nav-titre">{vert ? t('nav.espaceTechnicien') : t('nav.espaceClient')}</span>
              {nav.map((e) => (
                <NavLink
                  key={e.onglet}
                  to={e.to}
                  className={`nav-item ${vert ? 'vert' : ''} ${estActif(e, location, utilisateur) ? 'actif' : ''}`}
                >
                  {e.icone}
                  {e.libelle}
                </NavLink>
              ))}
            </nav>
            <div className="sidebar-pied">
              <BoutonLangue className="sombre" />
              <div className="carte-utilisateur">
                <span className={`avatar ${vert ? 'vert' : ''}`}>{initiales(utilisateur.nom)}</span>
                <span>
                  <span className="nom">{utilisateur.nom}</span>
                  <br />
                  <span className="role">{vert ? t('role.technicien') : t('role.client')}</span>
                </span>
                <button
                  type="button"
                  className="btn-deconnexion"
                  onClick={quitter}
                  title={t('nav.seDeconnecter')}
                  aria-label={t('nav.seDeconnecter')}
                >
                  {Icone.deconnexion(19)}
                </button>
              </div>
            </div>
          </>
        ) : null}
      </aside>

      {/* Barre supérieure (mobile) */}
      <header className="barre-mobile">
        <span className="marque-icone">{Icone.epingle(20)}</span>
        <span className="marque-nom">GeoAssist</span>
        <BoutonLangue className="sombre compacte" />
        {utilisateur ? (
          <span className="qui">
            <span className="nom">{utilisateur.nom}</span>
            <br />
            <span className="role">{vert ? t('role.technicien') : t('role.client')}</span>
          </span>
        ) : null}
      </header>

      <main className="contenu">
        <div className="page-entree" key={location.pathname}>
          {routes}
        </div>
        <footer className="pied">{t('pied.texte')}</footer>
      </main>

      {/* Navigation basse (mobile) */}
      {utilisateur ? (
        <nav className="nav-basse" aria-label={t('nav.principale')}>
          {nav.map((e) => (
            <NavLink
              key={e.onglet}
              to={e.to}
              className={`${vert ? 'vert' : ''} ${estActif(e, location, utilisateur) ? 'actif' : ''}`}
            >
              {e.icone}
              {e.libelle}
            </NavLink>
          ))}
          <button type="button" onClick={quitter} aria-label={t('nav.seDeconnecter')}>
            {Icone.deconnexion(20)}
            {t('nav.quitter')}
          </button>
        </nav>
      ) : null}
    </div>
  );
}
