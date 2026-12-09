import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icone, initiales } from '../components/ui';

const COMPTES_DEMO = [
  { role: 'Cliente', nom: 'Sara Benali', email: 'sara.client@geoassist.ma', vert: false },
  { role: 'Client', nom: 'Omar Idrissi', email: 'omar.client@geoassist.ma', vert: false },
  { role: 'Technicien', nom: 'Yassine El Fassi', email: 'yassine.tech@geoassist.ma', vert: true },
  { role: 'Technicien', nom: 'Karim Haddad', email: 'karim.tech@geoassist.ma', vert: true },
];

export default function Login() {
  const { connecter } = useAuth();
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
    if (!email.trim()) erreurs.email = 'Entrez votre adresse e-mail.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      erreurs.email = 'Cette adresse e-mail semble incomplète (ex. : nom@exemple.ma).';
    }
    if (!motDePasse) erreurs.motDePasse = 'Entrez votre mot de passe.';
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
              <span className="marque-slogan">Interventions techniques de proximité</span>
            </span>
          </span>
          <h1>
            Une panne&nbsp;? Un technicien est déjà{' '}
            <span className="surligne">près de chez vous</span>.
          </h1>
          <p>
            Signalez un problème sur vos sites, suivez son avancement en direct et laissez le
            technicien le plus proche s’en charger.
          </p>
        </div>
        <div className="hero-atouts">
          <div className="atout" style={{ '--i': 0 }}>
            <span className="icone-atout">{Icone.cle(21)}</span>
            <span>
              <strong>Signalez en 1 minute</strong>
              <span>Choisissez le site, décrivez la panne, c’est envoyé.</span>
            </span>
          </div>
          <div className="atout vert" style={{ '--i': 1 }}>
            <span className="icone-atout">{Icone.radar(21)}</span>
            <span>
              <strong>Techniciens à proximité</strong>
              <span>Les demandes les plus proches arrivent en premier.</span>
            </span>
          </div>
          <div className="atout" style={{ '--i': 2 }}>
            <span className="icone-atout">{Icone.horloge(21)}</span>
            <span>
              <strong>Suivi en temps réel</strong>
              <span>Journal, historique et délais, tout est visible.</span>
            </span>
          </div>
        </div>
      </section>

      <section className="connexion-zone">
        <div className="connexion-carte">
          <form className="formulaire panneau" onSubmit={soumettre} noValidate>
            <h1>Connexion</h1>
            <p className="sous-titre" style={{ marginBottom: 8 }}>
              Accédez à votre espace GeoAssist.
            </p>

            <label htmlFor="email">E-mail</label>
            <div className="champ">
              <span className="icone-champ">{Icone.enveloppe(19)}</span>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@exemple.ma"
                autoComplete="username"
                className={erreursChamps.email ? 'invalide' : ''}
                aria-invalid={Boolean(erreursChamps.email)}
              />
            </div>
            {erreursChamps.email ? <p className="erreur-champ">{erreursChamps.email}</p> : null}

            <label htmlFor="motDePasse">Mot de passe</label>
            <div className="champ">
              <span className="icone-champ">{Icone.cadenas(19)}</span>
              <input
                id="motDePasse"
                type="password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                placeholder="Votre mot de passe"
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
                {chargement ? 'Connexion…' : 'Se connecter'}
              </button>
            </div>
          </form>

          <div className="panneau comptes-demo">
            <p className="titre-demo">Comptes de démonstration</p>
            <p className="aide-demo">(mot de passe : demo1234) — cliquez pour remplir :</p>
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
                    <span className="nom">{c.nom}</span>
                    <br />
                    <span className="role">{c.role}</span>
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
