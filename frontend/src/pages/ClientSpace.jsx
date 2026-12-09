import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, formaterDate } from '../api/client';
import { libelleSecteur, useLangue } from '../i18n';
import GeoMap from '../components/GeoMap';
import {
  BadgeStatut, CompteurAnime, EtatVide, Icone, Isole, Squelettes, formaterNombre, useToast,
} from '../components/ui';

/** Conversion GeoJSON [longitude, latitude] → Leaflet [latitude, longitude]. */
const versLeaflet = (location) => [location.coordinates[1], location.coordinates[0]];

export default function ClientSpace() {
  const { t } = useLangue();
  const [params, setParams] = useSearchParams();
  const onglet = params.get('onglet') || 'sites';
  const [versionResume, setVersionResume] = useState(0);
  const rafraichirResume = useCallback(() => setVersionResume((v) => v + 1), []);
  const changerOnglet = (o) => setParams({ onglet: o }, { replace: true });

  return (
    <div>
      <div className="entete-page">
        <h1>
          {t('client.titre1')} <span className="accent-bleu">{t('client.titre2')}</span>
        </h1>
        <p className="sous-titre">{t('client.sousTitre')}</p>
      </div>

      <Resume version={versionResume} />

      <div className="onglets" role="tablist" aria-label={t('client.sections')}>
        <button
          role="tab"
          aria-selected={onglet === 'sites'}
          className={`onglet ${onglet === 'sites' ? 'actif' : ''}`}
          onClick={() => changerOnglet('sites')}
        >
          {Icone.batiment(18)} {t('nav.mesSites')}
        </button>
        <button
          role="tab"
          aria-selected={onglet === 'interventions'}
          className={`onglet ${onglet === 'interventions' ? 'actif' : ''}`}
          onClick={() => changerOnglet('interventions')}
        >
          {Icone.liste(18)} {t('nav.mesInterventions')}
        </button>
        <button
          role="tab"
          aria-selected={onglet === 'statistiques'}
          className={`onglet ${onglet === 'statistiques' ? 'actif' : ''}`}
          onClick={() => changerOnglet('statistiques')}
        >
          {Icone.graphique(18)} {t('nav.statistiques')}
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
  const { t } = useLangue();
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

  /* null tant que les chiffres ne sont pas chargés : « — » plutôt qu'un 0 trompeur. */
  const tuiles = [
    { libelle: t('client.resumeSites'), valeur: chiffres?.sites ?? null, icone: Icone.batiment(21) },
    { libelle: t('client.resumeSignalements'), valeur: chiffres?.signalements ?? null, icone: Icone.cle(21) },
    { libelle: t('client.resumeEnCours'), valeur: chiffres?.enCours ?? null, icone: Icone.horloge(21) },
    { libelle: t('client.resumeTerminees'), valeur: chiffres?.terminees ?? null, icone: Icone.cocheCercle(21), vert: true },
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
  const { t, langue } = useLangue();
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
    if (!nom.trim()) erreurs.nom = t('sites.errNom');
    if (!adresse.trim()) erreurs.adresse = t('sites.errAdresse');
    if (!position) erreurs.position = t('sites.errPosition');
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
      toast.succes(t('sites.cree'));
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
      toast.succes(t('sites.modifie'));
      setSiteEnEdition(null);
      charger();
      onChangement();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  };

  /* Squelettes au premier chargement seulement : ensuite on garde l'affichage. */
  if (chargement && sites.length === 0 && secteurs.length === 0) {
    return (
      <div className="grille-60">
        <div>
          <span className="sr-only">{t('sites.chargement')}</span>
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
          {t('sites.titre')} <span className="compte">{sites.length}</span>
        </h2>
        {erreur ? (
          <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
        ) : null}
        {sites.length === 0 ? (
          <EtatVide
            icone={Icone.batiment(34)}
            titre={t('sites.videTitre')}
            texte={t('sites.videTexte')}
            action={
              <button
                type="button"
                className="btn"
                onClick={() => champNomRef.current?.focus()}
              >
                {Icone.plus(17)} {t('sites.creerPremier')}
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
                    <h3><Isole>{site.nom}</Isole></h3>
                    <p className="meta">{Icone.epingle(15)} <Isole>{site.adresse}</Isole></p>
                  </div>
                  <span className="chip-secteur">{libelleSecteur(langue, site.secteur?.code, site.secteur?.libelle)}</span>
                </div>
                <p className="meta" style={{ marginTop: 12 }}>
                  {t('sites.secteur')} : {libelleSecteur(langue, site.secteur?.code, site.secteur?.libelle)} ·{' '}
                  {t('sites.coordonnees', {
                    lat: formaterNombre(site.location.coordinates[1], langue, 4, 4),
                    lng: formaterNombre(site.location.coordinates[0], langue, 4, 4),
                  })}
                </p>
                <div className="groupe-boutons">
                  <button
                    type="button"
                    className="btn secondaire petit"
                    onClick={() => ouvrirEdition(site)}
                  >
                    {Icone.crayon(15)} {t('commun.modifier')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h2 className="titre-section" style={{ marginTop: 0 }}>{t('sites.creerTitre')}</h2>
        <form className="formulaire panneau" onSubmit={creerSite} noValidate>
          <div className="etape-form">
            <span className="etape-numero">1</span>
            <div className="etape-corps">
              <label style={{ marginTop: 4 }}>{t('sites.position')}</label>
              <GeoMap
                centre={position || [32.25, -8.53]}
                marqueurs={sites.map((s) => ({
                  id: s._id,
                  position: versLeaflet(s.location),
                  popup: `${s.nom} — ${libelleSecteur(langue, s.secteur?.code, s.secteur?.libelle)}`,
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
                      ? t('sites.positionChoisie', {
                          lat: formaterNombre(position[0], langue, 4, 4),
                          lng: formaterNombre(position[1], langue, 4, 4),
                        })
                      : t('sites.cliquezCarte')}
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="etape-form">
            <span className="etape-numero">2</span>
            <div className="etape-corps">
              <label>{t('sites.nom')}</label>
              <input
                ref={champNomRef}
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder={t('sites.nomPlaceholder')}
                className={erreursChamps.nom ? 'invalide' : ''}
              />
              {erreursChamps.nom ? <p className="erreur-champ">{erreursChamps.nom}</p> : null}
              <label>{t('sites.adresse')}</label>
              <input
                value={adresse}
                onChange={(e) => setAdresse(e.target.value)}
                placeholder={t('sites.adressePlaceholder')}
                className={erreursChamps.adresse ? 'invalide' : ''}
              />
              {erreursChamps.adresse ? <p className="erreur-champ">{erreursChamps.adresse}</p> : null}
              <label>{t('sites.secteurActifs')}</label>
              <select value={secteur} onChange={(e) => setSecteur(e.target.value)} required>
                {secteurs.map((s) => (
                  <option key={s._id} value={s._id}>
                    {libelleSecteur(langue, s.code, s.libelle)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="groupe-boutons">
            <button type="submit" className="btn plein" disabled={envoi}>
              {envoi ? <span className="spinner" /> : Icone.plus(17)}
              {envoi ? t('sites.creation') : t('sites.creerBouton')}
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
            aria-label={t('sites.modifierTitre')}
          >
            <div className="icone-modale">{Icone.crayon(28)}</div>
            <h2>{t('sites.modifierTitre')}</h2>
            <label>{t('sites.nomCourt')}</label>
            <input
              value={siteEnEdition.nom}
              onChange={(e) => setSiteEnEdition({ ...siteEnEdition, nom: e.target.value })}
              required
            />
            <label>{t('sites.adresse')}</label>
            <input
              value={siteEnEdition.adresse}
              onChange={(e) => setSiteEnEdition({ ...siteEnEdition, adresse: e.target.value })}
              required
            />
            <p className="aide">
              {Icone.info(15)}
              <span>{t('sites.fige')}</span>
            </p>
            <div className="actions" style={{ marginTop: 20 }}>
              <button
                type="button"
                className="btn secondaire"
                onClick={() => setSiteEnEdition(null)}
                disabled={envoi}
              >
                {t('commun.annuler')}
              </button>
              <button type="submit" className="btn" disabled={envoi}>
                {envoi ? <span className="spinner" /> : Icone.coche(16)}
                {t('commun.enregistrer')}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function OngletInterventions({ onChangement, allerAuxSites }) {
  const { t, langue } = useLangue();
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
    if (!siteChoisi) erreurs.site = t('interv.errSite');
    if (!titre.trim()) erreurs.titre = t('interv.errTitre');
    if (!description.trim()) erreurs.description = t('interv.errDescription');
    setErreursChamps(erreurs);
    if (Object.keys(erreurs).length > 0) return;
    setEnvoi(true);
    try {
      await api('/interventions', {
        method: 'POST',
        body: { titre: titre.trim(), description: description.trim(), site: siteChoisi },
      });
      toast.succes(t('interv.signaleeToast'));
      setTitre('');
      setDescription('');
      /* Réinitialiser les filtres pour que le nouveau signalement soit visible
         (sinon il reste caché sous le filtre « Terminée », par exemple).
         Le changement de filtre relance le chargement via l'effet. */
      if (filtreStatut || filtreSecteur) {
        setFiltreStatut('');
        setFiltreSecteur('');
      } else {
        charger();
      }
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
          <span className="sr-only">{t('interv.chargement')}</span>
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
          {t('interv.titre')} <span className="compte">{interventions.length}</span>
        </h2>

        <label className="sr-only" htmlFor="filtre-secteur">{t('interv.filtrerSecteur')}</label>
        <div className="puces" role="group" aria-label={t('interv.filtrerStatut')}>
          <button
            type="button"
            className={`puce ${filtreStatut === '' ? 'actif' : ''}`}
            onClick={() => setFiltreStatut('')}
          >
            {t('commun.tous')}
          </button>
          {['a_prendre', 'affectee', 'en_cours', 'terminee'].map((v) => (
            <button
              key={v}
              type="button"
              className={`puce ${filtreStatut === v ? 'actif' : ''}`}
              onClick={() => setFiltreStatut(filtreStatut === v ? '' : v)}
            >
              {t(`statut.${v}`)}
            </button>
          ))}
        </div>
        <div className="barre-outils">
          <div className="champ-filtre">
            <label htmlFor="filtre-secteur">{t('interv.filtrerSecteur')}</label>
            <select
              id="filtre-secteur"
              value={filtreSecteur}
              onChange={(e) => setFiltreSecteur(e.target.value)}
            >
              <option value="">{t('commun.tous')}</option>
              {secteurs.map((s) => (
                <option key={s._id} value={s._id}>
                  {libelleSecteur(langue, s.code, s.libelle)}
                </option>
              ))}
            </select>
          </div>
          {chargement ? <span className="chargement"><span className="spinner sombre" /> {t('commun.chargement')}</span> : null}
        </div>

        {erreur ? (
          <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
        ) : null}

        {interventions.length === 0 ? (
          <EtatVide
            icone={Icone.cle(34)}
            titre={t('interv.videTitre')}
            texte={t('interv.videTexte')}
          />
        ) : (
          <ul className="liste">
            {interventions.map((i, idx) => (
              <li key={i._id} className="carte-item" style={{ '--i': idx }}>
                <h3>
                  <Link to={`/interventions/${i._id}`}><Isole>{i.titre}</Isole></Link>
                </h3>
                <div className="ligne-meta">
                  <BadgeStatut statut={i.statut} />
                  <span className="chip-secteur">{libelleSecteur(langue, i.secteur?.code, i.secteur?.libelle)}</span>
                  <span className="meta">{Icone.batiment(15)} <Isole>{i.site?.nom}</Isole></span>
                </div>
                <p className="meta">
                  {Icone.calendrier(15)} {t('interv.signaleeLe', { date: formaterDate(i.createdAt, langue) })}
                  {i.technicien ? (
                    <>
                      {' · '}{Icone.personne(15)} {t('interv.technicien', { nom: '' })}<Isole>{i.technicien.nom}</Isole>
                    </>
                  ) : null}
                </p>
                <div className="groupe-boutons">
                  <Link to={`/interventions/${i._id}`} className="btn secondaire petit">
                    {t('commun.voirDetail')}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h2 className="titre-section" style={{ marginTop: 0 }}>{t('interv.signalerTitre')}</h2>
        {sites.length === 0 ? (
          <EtatVide
            icone={Icone.batiment(34)}
            titre={t('interv.creerSiteDabord')}
            texte={t('interv.creerSiteTexte')}
            action={
              <button type="button" className="btn" onClick={allerAuxSites}>
                {Icone.plus(17)} {t('interv.allerSites')}
              </button>
            }
          />
        ) : (
          <form className="formulaire panneau" onSubmit={signaler} noValidate>
            <div className="etape-form">
              <span className="etape-numero">1</span>
              <div className="etape-corps">
                <label>{t('interv.siteConcerne')}</label>
                <select
                  value={siteChoisi}
                  onChange={(e) => setSiteChoisi(e.target.value)}
                  className={erreursChamps.site ? 'invalide' : ''}
                >
                  {sites.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.nom} ({libelleSecteur(langue, s.secteur?.code, s.secteur?.libelle)})
                    </option>
                  ))}
                </select>
                {erreursChamps.site ? <p className="erreur-champ">{erreursChamps.site}</p> : null}
              </div>
            </div>

            <div className="etape-form">
              <span className="etape-numero">2</span>
              <div className="etape-corps">
                <label>{t('interv.titrePanne')}</label>
                <input
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  placeholder={t('interv.titrePlaceholder')}
                  maxLength={200}
                  className={erreursChamps.titre ? 'invalide' : ''}
                />
                {erreursChamps.titre ? <p className="erreur-champ">{erreursChamps.titre}</p> : null}
                <label>{t('interv.description')}</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('interv.descriptionPlaceholder')}
                  maxLength={2000}
                  className={erreursChamps.description ? 'invalide' : ''}
                />
                <p className={`compteur-caracteres ${description.length > 1800 ? 'presque' : ''}`}>
                  {description.length}/2000 {t('commun.caracteres')}
                </p>
                {erreursChamps.description ? (
                  <p className="erreur-champ">{erreursChamps.description}</p>
                ) : null}
              </div>
            </div>

            <div className="groupe-boutons">
              <button type="submit" className="btn plein" disabled={envoi}>
                {envoi ? <span className="spinner" /> : Icone.envoi(17)}
                {envoi ? t('interv.envoi') : t('interv.signalerBouton')}
              </button>
            </div>
          </form>
        )}

        {interventions.length > 0 ? (
          <GeoMap
            marqueurs={interventions.map((i) => ({
              id: i._id,
              position: versLeaflet(i.location),
              popup: `${i.titre} — ${t(`statut.${i.statut}`)}`,
            }))}
            hauteur={320}
          />
        ) : null}
      </div>
    </div>
  );
}

function OngletStatistiques() {
  const { t, langue, rtl } = useLangue();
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
      <h2 className="titre-section" style={{ marginTop: 0 }}>{t('stats.titre')}</h2>
      <p className="sous-titre" style={{ marginBottom: 18 }}>
        {t('stats.sousTitre')}
      </p>

      <div className="puces" role="group" aria-label={t('stats.periode')}>
        <button type="button" className={`puce ${periode === 'tout' ? 'actif' : ''}`} onClick={() => choisirPeriode('tout')}>
          {t('stats.toutePeriode')}
        </button>
        <button type="button" className={`puce ${periode === '7j' ? 'actif' : ''}`} onClick={() => choisirPeriode('7j')}>
          {t('stats.7jours')}
        </button>
        <button type="button" className={`puce ${periode === '30j' ? 'actif' : ''}`} onClick={() => choisirPeriode('30j')}>
          {t('stats.30jours')}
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
            <label>{t('stats.du')}</label>
            <input
              type="date"
              lang={langue === 'ar' ? 'ar-MA' : 'fr-FR'}
              dir={rtl ? 'rtl' : 'ltr'}
              value={debut}
              onChange={(e) => setDebut(e.target.value)}
            />
          </div>
          <div>
            <label>{t('stats.au')}</label>
            <input
              type="date"
              lang={langue === 'ar' ? 'ar-MA' : 'fr-FR'}
              dir={rtl ? 'rtl' : 'ltr'}
              value={fin}
              onChange={(e) => setFin(e.target.value)}
            />
          </div>
        </div>
        <div className="groupe-boutons">
          <button type="submit" className="btn" disabled={chargement}>
            {chargement ? <span className="spinner" /> : Icone.recherche(16)}
            {t('stats.actualiser')}
          </button>
        </div>
      </form>

      {erreur ? (
        <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
      ) : null}

      {/* Premier chargement : squelettes. Rechargements : on garde les
          chiffres précédents (jamais de retour à 0) avec un léger fondu. */}
      {chargement && statistiques.length === 0 ? (
        <>
          <span className="sr-only">{t('stats.chargement')}</span>
          <Squelettes nombre={2} />
        </>
      ) : statistiques.length === 0 ? (
        <EtatVide
          icone={Icone.graphique(34)}
          titre={t('stats.videTitre')}
          texte={t('stats.videTexte')}
        />
      ) : (
        <div className={chargement ? 'contenu-en-chargement' : ''} aria-busy={chargement}>
          <div style={{ margin: '10px 0 22px' }}>
            {statistiques.map((s, i) => (
              <div className="barre-stat" key={s.secteurId} style={{ '--i': i }}>
                <div className="ligne">
                  <span className="secteur">
                    {libelleSecteur(langue, s.code, s.libelle)} {s.actif ? '' : t('stats.inactif')}
                  </span>
                  <span className="chiffres">
                    <strong>{s.total}</strong> {t('stats.auTotal')} · {s.terminees} {t('stats.termineesSuffixe')}
                    {s.delaiMoyenMinutes !== null ? (
                      <> · {t('stats.delaiMoyen')} <strong>{formaterNombre(s.delaiMoyenMinutes, langue, 1)} {t('stats.min')}</strong></>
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
                <th>{t('stats.colSecteur')}</th>
                <th>{t('stats.colTotal')}</th>
                <th>{t('stats.colTerminees')}</th>
                <th>{t('stats.colDelai')}</th>
              </tr>
            </thead>
            <tbody>
              {statistiques.map((s) => (
                <tr key={s.secteurId}>
                  <td>
                    {libelleSecteur(langue, s.code, s.libelle)} {s.actif ? '' : t('stats.inactif')}
                  </td>
                  <td>{s.total}</td>
                  <td>{s.terminees}</td>
                  <td>{s.delaiMoyenMinutes === null ? t('stats.nonRenseignee') : formaterNombre(s.delaiMoyenMinutes, langue, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
