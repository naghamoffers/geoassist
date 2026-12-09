import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, LIBELLES_STATUT, formaterDate } from '../api/client';
import GeoMap from '../components/GeoMap';
import {
  BadgeStatut, CompteurAnime, EtatVide, Icone, Squelettes, useToast,
} from '../components/ui';

/** Conversion GeoJSON [longitude, latitude] → Leaflet [latitude, longitude]. */
const versLeaflet = (location) => [location.coordinates[1], location.coordinates[0]];

export default function ClientSpace() {
  const [params, setParams] = useSearchParams();
  const onglet = params.get('onglet') || 'sites';
  const [versionResume, setVersionResume] = useState(0);
  const rafraichirResume = useCallback(() => setVersionResume((v) => v + 1), []);
  const changerOnglet = (o) => setParams({ onglet: o }, { replace: true });

  return (
    <div>
      <div className="entete-page">
        <h1>
          Espace <span className="accent-bleu">Client</span>
        </h1>
        <p className="sous-titre">Gérez vos sites, signalez des pannes et suivez vos interventions.</p>
      </div>

      <Resume version={versionResume} />

      <div className="onglets" role="tablist" aria-label="Sections de l’espace client">
        <button
          role="tab"
          aria-selected={onglet === 'sites'}
          className={`onglet ${onglet === 'sites' ? 'actif' : ''}`}
          onClick={() => changerOnglet('sites')}
        >
          {Icone.batiment(18)} Mes sites
        </button>
        <button
          role="tab"
          aria-selected={onglet === 'interventions'}
          className={`onglet ${onglet === 'interventions' ? 'actif' : ''}`}
          onClick={() => changerOnglet('interventions')}
        >
          {Icone.liste(18)} Mes interventions
        </button>
        <button
          role="tab"
          aria-selected={onglet === 'statistiques'}
          className={`onglet ${onglet === 'statistiques' ? 'actif' : ''}`}
          onClick={() => changerOnglet('statistiques')}
        >
          {Icone.graphique(18)} Statistiques
        </button>
      </div>

      <div className="contenu-onglet" key={onglet}>
        {onglet === 'sites' ? <OngletSites onChangement={rafraichirResume} /> : null}
        {onglet === 'interventions' ? (
          <OngletInterventions onChangement={rafraichirResume} allerAuxSites={() => changerOnglet('sites')} />
        ) : null}
        {onglet === 'statistiques' ? <OngletStatistiques /> : null}
      </div>
    </div>
  );
}

/** Bandeau de compteurs animés du tableau de bord. */
function Resume({ version }) {
  const [chiffres, setChiffres] = useState(null);

  useEffect(() => {
    let annule = false;
    Promise.all([api('/sites'), api('/interventions')])
      .then(([rSites, rInt]) => {
        if (annule) return;
        setChiffres({
          sites: rSites.sites.length,
          signalements: rInt.interventions.length,
          enCours: rInt.interventions.filter((i) => i.statut === 'en_cours').length,
          terminees: rInt.interventions.filter((i) => i.statut === 'terminee').length,
        });
      })
      .catch(() => {});
    return () => { annule = true; };
  }, [version]);

  const tuiles = [
    { libelle: 'Mes sites', valeur: chiffres?.sites ?? 0, icone: Icone.batiment(21) },
    { libelle: 'Mes signalements', valeur: chiffres?.signalements ?? 0, icone: Icone.cle(21) },
    { libelle: 'En cours', valeur: chiffres?.enCours ?? 0, icone: Icone.horloge(21) },
    { libelle: 'Terminées', valeur: chiffres?.terminees ?? 0, icone: Icone.cocheCercle(21), vert: true },
  ];

  return (
    <div className="tuiles resume-bandeau">
      {tuiles.map((t, i) => (
        <div className={`tuile ${t.vert ? 'vert' : ''}`} key={t.libelle} style={{ '--i': i }}>
          <div className="icone-tuile">{t.icone}</div>
          <div className="valeur">
            <CompteurAnime valeur={t.valeur} />
          </div>
          <div className="libelle">{t.libelle}</div>
        </div>
      ))}
    </div>
  );
}

function OngletSites({ onChangement }) {
  const toast = useToast();
  const [sites, setSites] = useState([]);
  const [secteurs, setSecteurs] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [nom, setNom] = useState('');
  const [adresse, setAdresse] = useState('');
  const [secteur, setSecteur] = useState('');
  const [position, setPosition] = useState(null);
  const [siteEnEdition, setSiteEnEdition] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreursChamps, setErreursChamps] = useState({});
  const champNomRef = useRef(null);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur('');
    try {
      const [rSites, rSecteurs] = await Promise.all([
        api('/sites'),
        api('/secteurs?actifs=true'),
      ]);
      setSites(rSites.sites);
      setSecteurs(rSecteurs.secteurs);
      if (rSecteurs.secteurs.length > 0) setSecteur((s) => s || rSecteurs.secteurs[0]._id);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  const creerSite = async (e) => {
    e.preventDefault();
    setErreur('');
    const erreurs = {};
    if (!nom.trim()) erreurs.nom = 'Donnez un nom à ce site (ex. : Pharmacie Al Manar).';
    if (!adresse.trim()) erreurs.adresse = 'Entrez l’adresse du site.';
    if (!position) erreurs.position = 'Choisissez la position du site en cliquant sur la carte.';
    setErreursChamps(erreurs);
    if (Object.keys(erreurs).length > 0) return;
    setEnvoi(true);
    try {
      await api('/sites', {
        method: 'POST',
        body: {
          nom: nom.trim(),
          adresse: adresse.trim(),
          secteur,
          location: { type: 'Point', coordinates: [position[1], position[0]] },
        },
      });
      toast.succes('Site créé.');
      setNom('');
      setAdresse('');
      setPosition(null);
      charger();
      onChangement();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  };

  const ouvrirEdition = (site) => {
    setSiteEnEdition({ ...site, nom: site.nom, adresse: site.adresse });
    setErreur('');
  };

  const enregistrerEdition = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      await api(`/sites/${siteEnEdition._id}`, {
        method: 'PATCH',
        body: { nom: siteEnEdition.nom, adresse: siteEnEdition.adresse },
      });
      toast.succes('Site modifié.');
      setSiteEnEdition(null);
      charger();
      onChangement();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  };

  if (chargement) {
    return (
      <div className="grille-60">
        <div>
          <span className="sr-only">Chargement de vos sites…</span>
          <Squelettes nombre={3} />
        </div>
        <Squelettes nombre={2} />
      </div>
    );
  }

  return (
    <div className="grille-60">
      <div>
        <h2 className="titre-section" style={{ marginTop: 0 }}>
          Mes sites <span className="compte">{sites.length}</span>
        </h2>
        {erreur ? (
          <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
        ) : null}
        {sites.length === 0 ? (
          <EtatVide
            icone={Icone.batiment(34)}
            titre="Aucun site pour le moment."
            texte="Créez votre premier site : placez-le sur la carte, donnez-lui un nom, et vous pourrez signaler des pannes dessus."
            action={
              <button
                type="button"
                className="btn"
                onClick={() => champNomRef.current?.focus()}
              >
                {Icone.plus(17)} Créer mon premier site
              </button>
            }
          />
        ) : (
          <ul className="liste">
            {sites.map((site, i) => (
              <li key={site._id} className="carte-item carte-site" style={{ '--i': i }}>
                <div className="rangee-haut">
                  <span className="icone-site">{Icone.batiment(22)}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3>{site.nom}</h3>
                    <p className="meta">{Icone.epingle(15)} {site.adresse}</p>
                  </div>
                  <span className="chip-secteur">{site.secteur?.libelle}</span>
                </div>
                <p className="meta" style={{ marginTop: 12 }}>
                  Secteur : {site.secteur?.libelle} · [{site.location.coordinates[0].toFixed(4)},{' '}
                  {site.location.coordinates[1].toFixed(4)}]
                </p>
                <div className="groupe-boutons">
                  <button
                    type="button"
                    className="btn secondaire petit"
                    onClick={() => ouvrirEdition(site)}
                  >
                    {Icone.crayon(15)} Modifier
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h2 className="titre-section" style={{ marginTop: 0 }}>Créer un site</h2>
        <form className="formulaire panneau" onSubmit={creerSite} noValidate>
          <div className="etape-form">
            <span className="etape-numero">1</span>
            <div className="etape-corps">
              <label style={{ marginTop: 4 }}>Position du site</label>
              <GeoMap
                centre={position || [32.25, -8.53]}
                marqueurs={sites.map((s) => ({
                  id: s._id,
                  position: versLeaflet(s.location),
                  popup: `${s.nom} — ${s.secteur?.libelle || ''}`,
                }))}
                selection={position}
                onPick={(p) => {
                  setPosition(p);
                  setErreursChamps((e) => ({ ...e, position: undefined }));
                }}
                hauteur={300}
              />
              {erreursChamps.position ? (
                <p className="erreur-champ">{erreursChamps.position}</p>
              ) : (
                <p className="aide">
                  {Icone.info(15)}
                  <span>
                    {position
                      ? `Position choisie : ${position[0].toFixed(4)}, ${position[1].toFixed(4)}`
                      : 'Cliquez sur la carte pour placer le site.'}
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="etape-form">
            <span className="etape-numero">2</span>
            <div className="etape-corps">
              <label>Nom du site</label>
              <input
                ref={champNomRef}
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Ex. : Pharmacie Al Manar"
                className={erreursChamps.nom ? 'invalide' : ''}
              />
              {erreursChamps.nom ? <p className="erreur-champ">{erreursChamps.nom}</p> : null}
              <label>Adresse</label>
              <input
                value={adresse}
                onChange={(e) => setAdresse(e.target.value)}
                placeholder="Ex. : Avenue Hassan II, Youssoufia"
                className={erreursChamps.adresse ? 'invalide' : ''}
              />
              {erreursChamps.adresse ? <p className="erreur-champ">{erreursChamps.adresse}</p> : null}
              <label>Secteur (actifs uniquement)</label>
              <select value={secteur} onChange={(e) => setSecteur(e.target.value)} required>
                {secteurs.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.libelle}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="groupe-boutons">
            <button type="submit" className="btn plein" disabled={envoi}>
              {envoi ? <span className="spinner" /> : Icone.plus(17)}
              {envoi ? 'Création…' : 'Créer le site'}
            </button>
          </div>
        </form>
      </div>

      {siteEnEdition ? (
        <div className="voile-modale" onClick={() => setSiteEnEdition(null)} role="presentation">
          <form
            className="modale large formulaire"
            onSubmit={enregistrerEdition}
            onClick={(e) => e.stopPropagation()}
            aria-label="Modifier le site"
          >
            <div className="icone-modale">{Icone.crayon(28)}</div>
            <h2>Modifier le site</h2>
            <label>Nom</label>
            <input
              value={siteEnEdition.nom}
              onChange={(e) => setSiteEnEdition({ ...siteEnEdition, nom: e.target.value })}
              required
            />
            <label>Adresse</label>
            <input
              value={siteEnEdition.adresse}
              onChange={(e) => setSiteEnEdition({ ...siteEnEdition, adresse: e.target.value })}
              required
            />
            <p className="aide">
              {Icone.info(15)}
              <span>La position et le secteur sont figés dès le premier signalement sur ce site.</span>
            </p>
            <div className="actions" style={{ marginTop: 20 }}>
              <button
                type="button"
                className="btn secondaire"
                onClick={() => setSiteEnEdition(null)}
                disabled={envoi}
              >
                Annuler
              </button>
              <button type="submit" className="btn" disabled={envoi}>
                {envoi ? <span className="spinner" /> : Icone.coche(16)}
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function OngletInterventions({ onChangement, allerAuxSites }) {
  const toast = useToast();
  const [interventions, setInterventions] = useState([]);
  const [sites, setSites] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('');
  const [filtreSecteur, setFiltreSecteur] = useState('');
  const [secteurs, setSecteurs] = useState([]);
  const [siteChoisi, setSiteChoisi] = useState('');
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreursChamps, setErreursChamps] = useState({});

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur('');
    try {
      const params = new URLSearchParams();
      if (filtreStatut) params.set('statut', filtreStatut);
      if (filtreSecteur) params.set('secteur', filtreSecteur);
      const [rInt, rSites, rSecteurs] = await Promise.all([
        api(`/interventions?${params.toString()}`),
        api('/sites'),
        api('/secteurs?actifs=true'),
      ]);
      setInterventions(rInt.interventions);
      setSites(rSites.sites);
      setSecteurs(rSecteurs.secteurs);
      if (rSites.sites.length > 0) setSiteChoisi((s) => s || rSites.sites[0]._id);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  }, [filtreStatut, filtreSecteur]);

  useEffect(() => {
    charger();
  }, [charger]);

  const signaler = async (e) => {
    e.preventDefault();
    setErreur('');
    const erreurs = {};
    if (!siteChoisi) erreurs.site = 'Choisissez le site concerné par la panne.';
    if (!titre.trim()) erreurs.titre = 'Donnez un titre court à la panne (ex. : Disjoncteur qui saute).';
    if (!description.trim()) erreurs.description = 'Décrivez le problème pour aider le technicien.';
    setErreursChamps(erreurs);
    if (Object.keys(erreurs).length > 0) return;
    setEnvoi(true);
    try {
      await api('/interventions', {
        method: 'POST',
        body: { titre: titre.trim(), description: description.trim(), site: siteChoisi },
      });
      toast.succes('Panne signalée. Une intervention « À prendre en charge » a été créée.');
      setTitre('');
      setDescription('');
      charger();
      onChangement();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  };

  if (chargement && interventions.length === 0) {
    return (
      <div className="grille-60">
        <div>
          <span className="sr-only">Chargement de vos interventions…</span>
          <Squelettes nombre={3} />
        </div>
        <Squelettes nombre={2} />
      </div>
    );
  }

  return (
    <div className="grille-60">
      <div>
        <h2 className="titre-section" style={{ marginTop: 0 }}>
          Mes signalements <span className="compte">{interventions.length}</span>
        </h2>

        <label className="sr-only" htmlFor="filtre-secteur">Filtrer par secteur</label>
        <div className="puces" role="group" aria-label="Filtrer par statut">
          <button
            type="button"
            className={`puce ${filtreStatut === '' ? 'actif' : ''}`}
            onClick={() => setFiltreStatut('')}
          >
            Tous
          </button>
          {Object.entries(LIBELLES_STATUT).map(([v, l]) => (
            <button
              key={v}
              type="button"
              className={`puce ${filtreStatut === v ? 'actif' : ''}`}
              onClick={() => setFiltreStatut(filtreStatut === v ? '' : v)}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="barre-outils">
          <div className="champ-filtre">
            <label htmlFor="filtre-secteur">Filtrer par secteur</label>
            <select
              id="filtre-secteur"
              value={filtreSecteur}
              onChange={(e) => setFiltreSecteur(e.target.value)}
            >
              <option value="">Tous</option>
              {secteurs.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.libelle}
                </option>
              ))}
            </select>
          </div>
          {chargement ? <span className="chargement"><span className="spinner sombre" /> Chargement…</span> : null}
        </div>

        {erreur ? (
          <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
        ) : null}

        {interventions.length === 0 ? (
          <EtatVide
            icone={Icone.cle(34)}
            titre="Aucune intervention avec ces filtres."
            texte="Essayez un autre statut ou un autre secteur, ou signalez une nouvelle panne avec le formulaire."
          />
        ) : (
          <ul className="liste">
            {interventions.map((i, idx) => (
              <li key={i._id} className="carte-item" style={{ '--i': idx }}>
                <h3>
                  <Link to={`/interventions/${i._id}`}>{i.titre}</Link>
                </h3>
                <div className="ligne-meta">
                  <BadgeStatut statut={i.statut} />
                  <span className="chip-secteur">{i.secteur?.libelle}</span>
                  <span className="meta">{Icone.batiment(15)} {i.site?.nom}</span>
                </div>
                <p className="meta">
                  {Icone.calendrier(15)} Signalée le {formaterDate(i.createdAt)}
                  {i.technicien ? (
                    <>
                      {' · '}{Icone.personne(15)} Technicien : {i.technicien.nom}
                    </>
                  ) : null}
                </p>
                <div className="groupe-boutons">
                  <Link to={`/interventions/${i._id}`} className="btn secondaire petit">
                    Voir le détail
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h2 className="titre-section" style={{ marginTop: 0 }}>Signaler une panne</h2>
        {sites.length === 0 ? (
          <EtatVide
            icone={Icone.batiment(34)}
            titre="Créez d’abord un site"
            texte="Pour signaler une panne, il vous faut au moins un site. Cela prend moins d’une minute."
            action={
              <button type="button" className="btn" onClick={allerAuxSites}>
                {Icone.plus(17)} Aller à Mes sites
              </button>
            }
          />
        ) : (
          <form className="formulaire panneau" onSubmit={signaler} noValidate>
            <div className="etape-form">
              <span className="etape-numero">1</span>
              <div className="etape-corps">
                <label>Site concerné</label>
                <select
                  value={siteChoisi}
                  onChange={(e) => setSiteChoisi(e.target.value)}
                  className={erreursChamps.site ? 'invalide' : ''}
                >
                  {sites.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.nom} ({s.secteur?.libelle})
                    </option>
                  ))}
                </select>
                {erreursChamps.site ? <p className="erreur-champ">{erreursChamps.site}</p> : null}
              </div>
            </div>

            <div className="etape-form">
              <span className="etape-numero">2</span>
              <div className="etape-corps">
                <label>Titre de la panne</label>
                <input
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  placeholder="Ex. : Disjoncteur du tableau électrique"
                  maxLength={200}
                  className={erreursChamps.titre ? 'invalide' : ''}
                />
                {erreursChamps.titre ? <p className="erreur-champ">{erreursChamps.titre}</p> : null}
                <label>Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Décrivez le problème : depuis quand, ce que vous avez déjà essayé…"
                  maxLength={2000}
                  className={erreursChamps.description ? 'invalide' : ''}
                />
                <p className={`compteur-caracteres ${description.length > 1800 ? 'presque' : ''}`}>
                  {description.length}/2000 caractères
                </p>
                {erreursChamps.description ? (
                  <p className="erreur-champ">{erreursChamps.description}</p>
                ) : null}
              </div>
            </div>

            <div className="groupe-boutons">
              <button type="submit" className="btn plein" disabled={envoi}>
                {envoi ? <span className="spinner" /> : Icone.envoi(17)}
                {envoi ? 'Envoi…' : 'Signaler la panne'}
              </button>
            </div>
          </form>
        )}

        {interventions.length > 0 ? (
          <GeoMap
            marqueurs={interventions.map((i) => ({
              id: i._id,
              position: versLeaflet(i.location),
              popup: `${i.titre} — ${LIBELLES_STATUT[i.statut]}`,
            }))}
            hauteur={320}
          />
        ) : null}
      </div>
    </div>
  );
}

function OngletStatistiques() {
  const [statistiques, setStatistiques] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [debut, setDebut] = useState('');
  const [fin, setFin] = useState('');
  const [periode, setPeriode] = useState('tout');
  const [barresPretes, setBarresPretes] = useState(false);

  const charger = useCallback(async (d = debut, f = fin) => {
    setChargement(true);
    setErreur('');
    setBarresPretes(false);
    try {
      const params = new URLSearchParams();
      if (d) params.set('debut', new Date(`${d}T00:00:00`).toISOString());
      if (f) params.set('fin', new Date(`${f}T23:59:59`).toISOString());
      const res = await api(`/statistiques/secteurs?${params.toString()}`);
      setStatistiques(res.statistiques);
      requestAnimationFrame(() => requestAnimationFrame(() => setBarresPretes(true)));
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  }, [debut, fin]);

  useEffect(() => {
    charger('', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choisirPeriode = (p) => {
    setPeriode(p);
    if (p === 'tout') {
      setDebut('');
      setFin('');
      charger('', '');
      return;
    }
    const jours = p === '7j' ? 7 : 30;
    const d = new Date(Date.now() - jours * 24 * 3600 * 1000);
    const iso = (x) => x.toISOString().slice(0, 10);
    setDebut(iso(d));
    setFin(iso(new Date()));
    charger(iso(d), iso(new Date()));
  };

  const totalMax = Math.max(1, ...statistiques.map((s) => s.total));

  return (
    <div className="panneau">
      <h2 className="titre-section" style={{ marginTop: 0 }}>Indicateurs par secteur</h2>
      <p className="sous-titre" style={{ marginBottom: 18 }}>
        Total, interventions terminées et délai moyen de résolution.
      </p>

      <div className="puces" role="group" aria-label="Période">
        <button type="button" className={`puce ${periode === 'tout' ? 'actif' : ''}`} onClick={() => choisirPeriode('tout')}>
          Toute la période
        </button>
        <button type="button" className={`puce ${periode === '7j' ? 'actif' : ''}`} onClick={() => choisirPeriode('7j')}>
          7 derniers jours
        </button>
        <button type="button" className={`puce ${periode === '30j' ? 'actif' : ''}`} onClick={() => choisirPeriode('30j')}>
          30 derniers jours
        </button>
      </div>

      <form
        className="formulaire"
        onSubmit={(e) => {
          e.preventDefault();
          setPeriode('perso');
          charger();
        }}
      >
        <div className="grille">
          <div>
            <label>Du</label>
            <input type="date" value={debut} onChange={(e) => setDebut(e.target.value)} />
          </div>
          <div>
            <label>Au</label>
            <input type="date" value={fin} onChange={(e) => setFin(e.target.value)} />
          </div>
        </div>
        <div className="groupe-boutons">
          <button type="submit" className="btn" disabled={chargement}>
            {chargement ? <span className="spinner" /> : Icone.recherche(16)}
            Actualiser
          </button>
        </div>
      </form>

      {erreur ? (
        <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
      ) : null}

      {chargement ? (
        <>
          <span className="sr-only">Chargement des statistiques…</span>
          <Squelettes nombre={2} />
        </>
      ) : statistiques.length === 0 ? (
        <EtatVide
          icone={Icone.graphique(34)}
          titre="Aucune intervention sur la période choisie."
          texte="Élargissez la période ou signalez une première panne pour voir vos indicateurs ici."
        />
      ) : (
        <>
          <div style={{ margin: '10px 0 22px' }}>
            {statistiques.map((s, i) => (
              <div className="barre-stat" key={s.secteurId} style={{ '--i': i }}>
                <div className="ligne">
                  <span className="secteur">
                    {s.libelle} {s.actif ? '' : '(inactif)'}
                  </span>
                  <span className="chiffres">
                    <strong>{s.total}</strong> au total · {s.terminees} terminée(s)
                    {s.delaiMoyenMinutes !== null ? (
                      <> · délai moyen <strong>{s.delaiMoyenMinutes} min</strong></>
                    ) : null}
                  </span>
                </div>
                <div className="piste">
                  <div
                    className="remplissage"
                    style={{ width: barresPretes ? `${(s.total / totalMax) * 100}%` : '0%' }}
                  />
                </div>
              </div>
            ))}
          </div>

          <table className="tableau">
            <thead>
              <tr>
                <th>Secteur</th>
                <th>Total</th>
                <th>Terminées</th>
                <th>Délai moyen (min)</th>
              </tr>
            </thead>
            <tbody>
              {statistiques.map((s) => (
                <tr key={s.secteurId}>
                  <td>
                    {s.libelle} {s.actif ? '' : '(inactif)'}
                  </td>
                  <td>{s.total}</td>
                  <td>{s.terminees}</td>
                  <td>{s.delaiMoyenMinutes === null ? 'Non renseignée' : s.delaiMoyenMinutes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
