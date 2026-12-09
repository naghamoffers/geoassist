import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icone, Isole, initiales } from '../components/ui';
import { useLangue } from '../i18n';

const COMPTES_DEMO = [
  { role: 'role.cliente', nom: 'Sara Benali', email: 'sara.client@geoassist.ma', vert: false },
  { role: 'role.client', nom: 'Omar Idrissi', email: 'omar.client@geoassist.ma', vert: false },
  { role: 'role.technicien', nom: 'Yassine El Fassi', email: 'yassine.tech@geoassist.ma', vert: true },
  { role: 'role.technicien', nom: 'Karim Haddad', email: 'karim.tech@geoassist.ma', vert: true },
];

export default function Login() {
  const { connecter } = useAuth();
  const { t } = useLangue();
  const naviguer = useNavigate();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');
  const [erreursChamps, setErreursChamps] = useState({});
  const [chargement, setChargement] = useState(false);
  const [compteChoisi, setCompteChoisi] = useState('');
  const [attirerBouton, setAttirerBouton] = useState(false);

  const valider = () => {
    const erreurs = {};
    if (!email.trim()) erreurs.email = t('connexion.errEmailVide');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      erreurs.email = t('connexion.errEmailIncomplet');
    }
    if (!motDePasse) erreurs.motDePasse = t('connexion.errMotDePasseVide');
    setErreursChamps(erreurs);
    return Object.keys(erreurs).length === 0;
  };

  const soumettre = async (e) => {
    e.preventDefault();
    setErreur('');
    if (!valider()) return;
    setChargement(true);
    try {
      const utilisateur = await connecter(email.trim(), motDePasse);
      naviguer(utilisateur.role === 'client' ? '/client' : '/technicien');
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  };

  const remplir = (compte) => {
    setEmail(compte.email);
    setMotDePasse('demo1234');
    setCompteChoisi(compte.email);
    setErreursChamps({});
    setErreur('');
    setAttirerBouton(false);
    requestAnimationFrame(() => setAttirerBouton(true));
  };

  return (
    <div className="connexion-page">
      <section className="connexion-hero">
        <div className="hero-contenu">
          <span className="marque" style={{ padding: 0 }}>
            <span className="marque-icone">{Icone.epingle(24)}</span>
            <span>
              <span className="marque-nom">GeoAssist</span>
              <br />
              <span className="marque-slogan">{t('marque.slogan')}</span>
            </span>
          </span>
          <h1>
            {t('connexion.heroTitre1')}{' '}
            <span className="surligne">{t('connexion.heroTitre2')}</span>
          </h1>
          <p>{t('connexion.heroTexte')}</p>
        </div>
        <div className="hero-atouts">
          <div className="atout" style={{ '--i': 0 }}>
            <span className="icone-atout">{Icone.cle(21)}</span>
            <span>
              <strong>{t('connexion.atout1Titre')}</strong>
              <span>{t('connexion.atout1Texte')}</span>
            </span>
          </div>
          <div className="atout vert" style={{ '--i': 1 }}>
            <span className="icone-atout">{Icone.radar(21)}</span>
            <span>
              <strong>{t('connexion.atout2Titre')}</strong>
              <span>{t('connexion.atout2Texte')}</span>
            </span>
          </div>
          <div className="atout" style={{ '--i': 2 }}>
            <span className="icone-atout">{Icone.horloge(21)}</span>
            <span>
              <strong>{t('connexion.atout3Titre')}</strong>
              <span>{t('connexion.atout3Texte')}</span>
            </span>
          </div>
        </div>
      </section>

      <section className="connexion-zone">
        <div className="connexion-carte">
          <form className="formulaire panneau" onSubmit={soumettre} noValidate>
            <h1>{t('connexion.titre')}</h1>
            <p className="sous-titre" style={{ marginBottom: 8 }}>
              {t('connexion.sousTitre')}
            </p>

            <label htmlFor="email">{t('connexion.email')}</label>
            <div className="champ">
              <span className="icone-champ">{Icone.enveloppe(19)}</span>
              <input
                id="email"
                type="email"
                dir="auto"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('connexion.emailPlaceholder')}
                autoComplete="username"
                className={erreursChamps.email ? 'invalide' : ''}
                aria-invalid={Boolean(erreursChamps.email)}
              />
            </div>
            {erreursChamps.email ? <p className="erreur-champ">{erreursChamps.email}</p> : null}

            <label htmlFor="motDePasse">{t('connexion.motDePasse')}</label>
            <div className="champ">
              <span className="icone-champ">{Icone.cadenas(19)}</span>
              <input
                id="motDePasse"
                type="password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                placeholder={t('connexion.motDePassePlaceholder')}
                autoComplete="current-password"
                className={erreursChamps.motDePasse ? 'invalide' : ''}
                aria-invalid={Boolean(erreursChamps.motDePasse)}
              />
            </div>
            {erreursChamps.motDePasse ? (
              <p className="erreur-champ">{erreursChamps.motDePasse}</p>
            ) : null}

            {erreur ? (
              <p className="erreur">
                {Icone.alerte(19)}
                <span>{erreur}</span>
              </p>
            ) : null}

            <div className="groupe-boutons">
              <button
                type="submit"
                className={`btn plein ${attirerBouton ? 'attention' : ''}`}
                disabled={chargement}
              >
                {chargement ? <span className="spinner" /> : null}
                {chargement ? t('connexion.enCours') : t('connexion.seConnecter')}
              </button>
            </div>
          </form>

          <div className="panneau comptes-demo">
            <p className="titre-demo">{t('connexion.comptesDemo')}</p>
            <p className="aide-demo">{t('connexion.aideDemo')}</p>
            <div className="grille-demo">
              {COMPTES_DEMO.map((c) => (
                <button
                  key={c.email}
                  type="button"
                  className={`carte-demo ${c.vert ? 'vert' : ''} ${compteChoisi === c.email ? 'choisi' : ''}`}
                  onClick={() => remplir(c)}
                >
                  <span className={`avatar ${c.vert ? 'vert' : ''}`}>{initiales(c.nom)}</span>
                  <span>
                    <span className="nom"><Isole>{c.nom}</Isole></span>
                    <br />
                    <span className="role">{t(c.role)}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
