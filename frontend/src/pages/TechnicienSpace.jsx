import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, formaterDate } from '../api/client';
import { useAuth } from '../context/AuthContext';
import GeoMap from '../components/GeoMap';
import {
  BadgeStatut, CompteurAnime, EtatVide, Icone, ModaleConfirmation,
  Squelettes, formaterDistance, useToast,
} from '../components/ui';

const versLeaflet = (location) => [location.coordinates[1], location.coordinates[0]];

export default function TechnicienSpace() {
  const { utilisateur } = useAuth();
  const [params, setParams] = useSearchParams();
  const onglet = params.get('onglet') || 'recherche';
  const changerOnglet = (o) => setParams({ onglet: o }, { replace: true });
  /* État local après enregistrement (position / disponibilité) sans recharger la session. */
  const [profilLocal, setProfilLocal] = useState(null);
  const disponible = profilLocal?.disponible ?? utilisateur?.disponible ?? false;
  const location = profilLocal?.location ?? utilisateur?.location ?? null;
  const [missions, setMissions] = useState([]);

  const chargerMissions = useCallback(async () => {
    try {
      const res = await api('/interventions');
      setMissions(res.interventions);
    } catch {
      /* le bandeau reste silencieux si l'appel échoue */
    }
  }, []);

  useEffect(() => {
    chargerMissions();
  }, [chargerMissions]);

  const actives = missions.filter((m) => m.statut === 'affectee' || m.statut === 'en_cours').length;
  const terminees = missions.filter((m) => m.statut === 'terminee').length;

  return (
    <div>
      <div className="entete-page">
        <h1>
          Espace <span className="accent-vert">Technicien</span>
        </h1>
        <p className="sous-titre">
          Déclarez votre disponibilité, enregistrez votre position et prenez des demandes proches.
        </p>
      </div>

      <div className="tuiles resume-bandeau" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="tuile vert" style={{ '--i': 0 }}>
          <div className="icone-tuile">{Icone.mission(21)}</div>
          <div className="valeur"><CompteurAnime valeur={actives} /></div>
          <div className="libelle">Mission active</div>
        </div>
        <div className="tuile vert" style={{ '--i': 1 }}>
          <div className="icone-tuile">{Icone.cocheCercle(21)}</div>
          <div className="valeur"><CompteurAnime valeur={terminees} /></div>
          <div className="libelle">Missions terminées</div>
        </div>
        <div className="tuile vert" style={{ '--i': 2 }}>
          <div className="icone-tuile">{Icone.navigation(21)}</div>
          <div className={`statut-dispo ${disponible ? 'actif' : ''}`} style={{ fontSize: '1.25rem' }}>
            <span className="point" />
            {disponible ? 'Disponible' : 'Indisponible'}
          </div>
          <div className="libelle">Disponibilité</div>
        </div>
      </div>

      {!disponible || !location ? (
        <p className="alerte" style={{ marginBottom: 20 }}>
          {Icone.alerte(19)}
          <span style={{ flex: 1 }}>
            {!disponible
              ? 'Vous êtes indisponible : passez disponible pour recevoir des demandes proches.'
              : 'Enregistrez votre position pour voir les demandes autour de vous.'}
          </span>
          <button
            type="button"
            className="btn vert petit"
            onClick={() => changerOnglet('position')}
          >
            {!disponible ? 'Passer disponible' : 'Enregistrer ma position'}
          </button>
        </p>
      ) : null}

      <div className="onglets" role="tablist" aria-label="Sections de l’espace technicien">
        <button
          role="tab"
          aria-selected={onglet === 'recherche'}
          className={`onglet vert ${onglet === 'recherche' ? 'actif' : ''}`}
          onClick={() => changerOnglet('recherche')}
        >
          {Icone.radar(18)} Demandes proches
        </button>
        <button
          role="tab"
          aria-selected={onglet === 'missions'}
          className={`onglet vert ${onglet === 'missions' ? 'actif' : ''}`}
          onClick={() => changerOnglet('missions')}
        >
          {Icone.mission(18)} Mes missions
        </button>
        <button
          role="tab"
          aria-selected={onglet === 'position'}
          className={`onglet vert ${onglet === 'position' ? 'actif' : ''}`}
          onClick={() => changerOnglet('position')}
        >
          {Icone.navigation(18)} Position et disponibilité
        </button>
      </div>

      <div className="contenu-onglet" key={onglet}>
        {onglet === 'recherche' ? (
          <OngletRecherche
            disponible={disponible}
            location={location}
            allerPosition={() => changerOnglet('position')}
            onPrise={chargerMissions}
          />
        ) : null}
        {onglet === 'missions' ? <OngletMissions onChangement={chargerMissions} /> : null}
        {onglet === 'position' ? (
          <OngletPosition
            disponibleInitial={disponible}
            locationInitiale={location}
            onProfil={(p) => setProfilLocal((avant) => ({ ...avant, ...p }))}
          />
        ) : null}
      </div>
    </div>
  );
}

function OngletRecherche({ disponible, location, allerPosition, onPrise }) {
  const toast = useToast();
  const [rayon, setRayon] = useState(10);
  const [resultats, setResultats] = useState([]);
  const [rechercheFaite, setRechercheFaite] = useState(false);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');
  const [aConfirmer, setAConfirmer] = useState(null);
  const [priseEnCours, setPriseEnCours] = useState(false);

  const rechercher = useCallback(async (r = rayon) => {
    setChargement(true);
    setErreur('');
    try {
      const res = await api(`/interventions/proches?rayon=${r}`);
      setResultats(res.resultats);
      setRechercheFaite(true);
    } catch (err) {
      setErreur(err.message);
      setResultats([]);
      setRechercheFaite(true);
    } finally {
      setChargement(false);
    }
  }, [rayon]);

  useEffect(() => {
    rechercher();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirmerPrise = async () => {
    if (!aConfirmer) return;
    setPriseEnCours(true);
    setErreur('');
    try {
      await api(`/interventions/${aConfirmer._id}/prise-en-charge`, {
        method: 'PATCH',
        body: { rayon },
      });
      toast.succes('Intervention prise en charge. Retrouvez-la dans « Mes missions ».');
      setAConfirmer(null);
      onPrise();
      rechercher();
    } catch (err) {
      setErreur(err.message);
      setAConfirmer(null);
    } finally {
      setPriseEnCours(false);
    }
  };

  const positionTech = location ? versLeaflet(location) : null;
  const remplissage = `${((rayon - 0.1) / (50 - 0.1)) * 100}%`;

  return (
    <div className="grille-60">
      <div>
        <h2 className="titre-section" style={{ marginTop: 0 }}>
          Demandes à proximité
          {rechercheFaite && !erreur ? <span className="compte vert">{resultats.length}</span> : null}
        </h2>

        <form
          className="formulaire vert panneau"
          onSubmit={(e) => {
            e.preventDefault();
            rechercher();
          }}
        >
          <div className="rangee" style={{ justifyContent: 'space-between' }}>
            <label style={{ margin: 0 }}>Rayon de recherche (0,1 à 50 km)</label>
            <span className="rayon-valeur">
              {formaterDistance(rayon)} <small>km</small>
            </span>
          </div>
          <div className="curseur-zone">
            <input
              type="range"
              className="curseur"
              min="0.1"
              max="50"
              step="0.1"
              value={rayon}
              style={{ '--rempli': remplissage }}
              onChange={(e) => setRayon(Number(e.target.value))}
              aria-label="Rayon de recherche en kilomètres"
            />
          </div>
          <div className="puces" style={{ margin: '10px 0 4px' }}>
            {[5, 10, 25, 50].map((r) => (
              <button
                key={r}
                type="button"
                className={`puce vert ${rayon === r ? 'actif' : ''}`}
                onClick={() => {
                  setRayon(r);
                  rechercher(r);
                }}
              >
                {r} km
              </button>
            ))}
          </div>
          <div className="groupe-boutons">
            <button type="submit" className="btn vert plein" disabled={chargement}>
              {chargement ? <span className="spinner" /> : Icone.recherche(17)}
              {chargement ? 'Recherche…' : 'Rechercher'}
            </button>
          </div>
          <p className="aide">
            {Icone.info(15)}
            <span>
              Jusqu’à 5 demandes ouvertes, de la plus proche à la plus éloignée. Seul le nom du
              site, le secteur et la distance sont affichés avant la prise en charge.
            </span>
          </p>
        </form>

        {erreur ? (
          <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
        ) : null}

        {chargement && resultats.length === 0 ? (
          <Squelettes nombre={3} />
        ) : !rechercheFaite ? null : resultats.length === 0 && !erreur ? (
          <EtatVide
            vert
            icone={Icone.radar(34)}
            titre="Aucune demande ouverte dans ce rayon."
            texte={
              !disponible
                ? 'Passez disponible et vérifiez votre position, puis relancez la recherche.'
                : 'Élargissez le rayon de recherche pour voir plus de demandes autour de vous.'
            }
            action={
              !disponible ? (
                <button type="button" className="btn vert" onClick={allerPosition}>
                  {Icone.navigation(17)} Passer disponible
                </button>
              ) : (
                <button
                  type="button"
                  className="btn vert"
                  onClick={() => {
                    setRayon(50);
                    rechercher(50);
                  }}
                >
                  {Icone.radar(17)} Élargir à 50 km
                </button>
              )
            }
          />
        ) : (
          <ul className="liste">
            {resultats.map((r, i) => (
              <li key={r._id} className="carte-item carte-demande" style={{ '--i': i }}>
                <div className="distance-bloc">
                  {Icone.epingle(20)}
                  <span className="valeur">{formaterDistance(r.distanceKm)}</span>
                  <span className="unite">km</span>
                </div>
                <div className="corps">
                  <h3>
                    <Link to={`/interventions/${r._id}`}>{r.titre}</Link>
                  </h3>
                  <div className="ligne-meta">
                    <span className="chip-secteur vert">{r.secteur}</span>
                    <span className="meta">{Icone.batiment(15)} {r.nomSite}</span>
                  </div>
                  <p className="meta">{r.description}</p>
                  <p className="meta">
                    {Icone.calendrier(15)} Signalée le {formaterDate(r.createdAt)}
                  </p>
                  <div className="groupe-boutons">
                    <button
                      type="button"
                      className="btn vert"
                      onClick={() => setAConfirmer(r)}
                    >
                      {Icone.main(18)} Prendre en charge
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h2 className="titre-section" style={{ marginTop: 0 }}>Carte</h2>
        <GeoMap
          centre={positionTech || [32.25, -8.53]}
          marqueurs={resultats.map((r) => ({
            id: r._id,
            position: versLeaflet(r.location),
            popup: `${r.titre} — ${formaterDistance(r.distanceKm)} km`,
            variante: 'ambre',
          }))}
          positionTechnicien={positionTech}
          hauteur={440}
        />
        <p className="aide" style={{ marginTop: 10 }}>
          {Icone.info(15)}
          <span>Le point vert animé, c’est vous. Les épingles orange sont les demandes ouvertes.</span>
        </p>
      </div>

      <ModaleConfirmation
        ouverte={Boolean(aConfirmer)}
        vert
        titre="Prendre en charge cette intervention ?"
        texte={
          aConfirmer
            ? `« ${aConfirmer.titre} » (${aConfirmer.nomSite}, à ${formaterDistance(aConfirmer.distanceKm)} km) vous sera affectée. Vous pourrez ensuite la démarrer depuis « Mes missions ».`
            : ''
        }
        libelleConfirmer="Prendre en charge"
        enCours={priseEnCours}
        onConfirmer={confirmerPrise}
        onAnnuler={() => setAConfirmer(null)}
      />
    </div>
  );
}

function OngletMissions({ onChangement }) {
  const toast = useToast();
  const [missions, setMissions] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [aConfirmer, setAConfirmer] = useState(null); // { mission, statut, question, libelle }
  const [actionEnCours, setActionEnCours] = useState(false);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur('');
    try {
      const res = await api('/interventions');
      setMissions(res.interventions);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  const confirmer = async () => {
    if (!aConfirmer) return;
    setActionEnCours(true);
    setErreur('');
    try {
      await api(`/interventions/${aConfirmer.mission._id}/statut`, {
        method: 'PATCH',
        body: { statut: aConfirmer.statut },
      });
      toast.succes(aConfirmer.statut === 'terminee' ? 'Mission terminée.' : 'Mission démarrée.');
      setAConfirmer(null);
      charger();
      onChangement();
    } catch (err) {
      setErreur(err.message);
      setAConfirmer(null);
    } finally {
      setActionEnCours(false);
    }
  };

  if (chargement) {
    return (
      <>
        <span className="sr-only">Chargement de vos missions…</span>
        <Squelettes nombre={3} />
      </>
    );
  }

  const actives = missions.filter((m) => m.statut === 'affectee' || m.statut === 'en_cours');
  const terminees = missions.filter((m) => m.statut === 'terminee');

  const carteMission = (m, i, terminee = false) => (
    <li key={m._id} className="carte-item" style={{ '--i': i }}>
      <h3>
        <Link to={`/interventions/${m._id}`}>{m.titre}</Link>
      </h3>
      <div className="ligne-meta">
        <BadgeStatut statut={m.statut} />
        <span className="chip-secteur vert">{m.secteur?.libelle}</span>
        <span className="meta">{Icone.batiment(15)} {m.site?.nom}</span>
      </div>
      <p className="meta">
        {Icone.calendrier(15)}{' '}
        {terminee
          ? `Clôturée le ${formaterDate(m.dateCloture)}`
          : `Signalée le ${formaterDate(m.createdAt)}`}
      </p>
      <div className="groupe-boutons">
        {m.statut === 'affectee' ? (
          <button
            type="button"
            className="btn vert"
            onClick={() =>
              setAConfirmer({
                mission: m,
                statut: 'en_cours',
                question: 'Démarrer cette mission ?',
                texte: `« ${m.titre} » passera en cours. Le client verra que vous avez commencé.`,
                libelle: 'Démarrer la mission',
              })
            }
          >
            {Icone.lecture(17)} Démarrer la mission
          </button>
        ) : null}
        {m.statut === 'en_cours' ? (
          <button
            type="button"
            className="btn vert"
            onClick={() =>
              setAConfirmer({
                mission: m,
                statut: 'terminee',
                question: 'Terminer cette mission ?',
                texte: `« ${m.titre} » sera clôturée et vous redeviendrez libre pour une nouvelle demande.`,
                libelle: 'Terminer la mission',
              })
            }
          >
            {Icone.drapeau(17)} Terminer la mission
          </button>
        ) : null}
        <Link to={`/interventions/${m._id}`} className="btn secondaire vert">
          Voir le détail
        </Link>
      </div>
    </li>
  );

  return (
    <div>
      {erreur ? (
        <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
      ) : null}

      <h2 className="titre-section" style={{ marginTop: 0 }}>
        Missions actives <span className="compte vert">{actives.length}</span>
      </h2>
      {actives.length === 0 ? (
        <EtatVide
          vert
          icone={Icone.mission(34)}
          titre="Aucune mission active."
          texte="Recherchez une demande proche pour en prendre une."
        />
      ) : (
        <ul className="liste">{actives.map((m, i) => carteMission(m, i))}</ul>
      )}

      <h2 className="titre-section">
        Missions terminées <span className="compte vert">{terminees.length}</span>
      </h2>
      {terminees.length === 0 ? (
        <EtatVide
          vert
          icone={Icone.cocheCercle(34)}
          titre="Aucune mission terminée."
          texte="Vos missions clôturées apparaîtront ici, avec leur date de clôture."
        />
      ) : (
        <ul className="liste">{terminees.map((m, i) => carteMission(m, i, true))}</ul>
      )}

      <ModaleConfirmation
        ouverte={Boolean(aConfirmer)}
        vert
        titre={aConfirmer?.question || ''}
        texte={aConfirmer?.texte || ''}
        libelleConfirmer={aConfirmer?.libelle || 'Confirmer'}
        enCours={actionEnCours}
        onConfirmer={confirmer}
        onAnnuler={() => setAConfirmer(null)}
      />
    </div>
  );
}

function OngletPosition({ disponibleInitial, locationInitiale, onProfil }) {
  const { utilisateur } = useAuth();
  const toast = useToast();
  const [disponible, setDisponible] = useState(disponibleInitial);
  const [position, setPosition] = useState(
    locationInitiale ? versLeaflet(locationInitiale) : null
  );
  const [erreur, setErreur] = useState('');
  const [messageGeo, setMessageGeo] = useState('');
  const [enregistrement, setEnregistrement] = useState(false);
  const [basculeEnCours, setBasculeEnCours] = useState(false);
  const [dateMaj, setDateMaj] = useState(utilisateur?.dateMajPosition || null);

  const geolocaliser = () => {
    setMessageGeo('');
    if (!navigator.geolocation) {
      setMessageGeo("La géolocalisation n'est pas disponible sur ce navigateur : cliquez sur la carte.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setPosition([pos.coords.latitude, pos.coords.longitude]),
      () => setMessageGeo("Autorisation refusée : cliquez sur la carte pour choisir votre position manuellement."),
      { timeout: 10000 }
    );
  };

  const enregistrerPosition = async () => {
    if (!position) {
      setErreur('Choisissez d’abord votre position (géolocalisation ou clic sur la carte).');
      return;
    }
    setErreur('');
    setEnregistrement(true);
    try {
      const location = { type: 'Point', coordinates: [position[1], position[0]] };
      await api('/techniciens/me/position', { method: 'PATCH', body: { location } });
      toast.succes('Position enregistrée.');
      setDateMaj(new Date().toISOString());
      onProfil({ location });
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnregistrement(false);
    }
  };

  const changerDisponibilite = async () => {
    if (basculeEnCours) return;
    setErreur('');
    setBasculeEnCours(true);
    const nouvelle = !disponible;
    setDisponible(nouvelle); // retour visuel immédiat
    try {
      await api('/techniciens/me/disponibilite', {
        method: 'PATCH',
        body: { disponible: nouvelle },
      });
      toast.succes(nouvelle ? 'Vous êtes maintenant disponible.' : 'Vous êtes maintenant indisponible.');
      onProfil({ disponible: nouvelle });
    } catch (err) {
      setDisponible(!nouvelle);
      setErreur(err.message);
    } finally {
      setBasculeEnCours(false);
    }
  };

  return (
    <div className="grille-60">
      <div className="panneau">
        <h2 className="titre-section" style={{ marginTop: 0 }}>Disponibilité</h2>
        <div className="ligne-disponibilite">
          <button
            type="button"
            role="switch"
            aria-checked={disponible}
            aria-label={disponible ? 'Passer indisponible' : 'Passer disponible'}
            className={`interrupteur ${disponible ? 'actif' : ''}`}
            onClick={changerDisponibilite}
          >
            <span className="boule">{disponible ? Icone.coche(16) : Icone.croix(14)}</span>
          </button>
          <div>
            <p className={`statut-dispo ${disponible ? 'actif' : ''}`} style={{ margin: 0 }}>
              <span className="point" />
              {disponible ? 'Disponible' : 'Indisponible'}
            </p>
            <p className="meta" style={{ margin: '3px 0 0' }}>
              Statut actuel : <strong>{disponible ? 'Disponible' : 'Indisponible'}</strong>
            </p>
          </div>
          <button
            type="button"
            className={`btn ${disponible ? 'secondaire vert' : 'vert'}`}
            style={{ marginLeft: 'auto' }}
            onClick={changerDisponibilite}
            disabled={basculeEnCours}
          >
            {disponible ? 'Passer indisponible' : 'Passer disponible'}
          </button>
        </div>
        <p className="aide" style={{ marginTop: 14 }}>
          {Icone.info(15)}
          <span>
            Pour chercher ou prendre une demande, vous devez être disponible, avoir une position
            enregistrée et n’avoir aucune mission active. Une indisponibilité n’interrompt pas une
            mission déjà prise.
          </span>
        </p>

        <h2 className="titre-section">Dernière position</h2>
        <p className="meta">
          {Icone.horloge(15)}{' '}
          {dateMaj
            ? `Mise à jour le ${formaterDate(dateMaj)}`
            : 'Aucune position enregistrée.'}
        </p>
        {erreur ? (
          <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
        ) : null}
        {messageGeo ? (
          <p className="alerte">{Icone.alerte(19)}<span>{messageGeo}</span></p>
        ) : null}
        <div className="groupe-boutons">
          <button type="button" className="btn secondaire vert" onClick={geolocaliser}>
            {Icone.navigation(17)} Me géolocaliser
          </button>
          <button
            type="button"
            className="btn vert"
            disabled={enregistrement || !position}
            onClick={enregistrerPosition}
          >
            {enregistrement ? <span className="spinner" /> : Icone.epingle(17)}
            {enregistrement ? 'Enregistrement…' : 'Enregistrer cette position'}
          </button>
        </div>
        <p className="aide">
          {Icone.info(15)}
          <span>
            {position
              ? `Position choisie : ${position[0].toFixed(4)}, ${position[1].toFixed(4)}`
              : 'Cliquez sur la carte pour choisir votre position.'}
          </span>
        </p>
      </div>

      <GeoMap
        centre={position || [32.25, -8.53]}
        selection={position}
        onPick={setPosition}
        hauteur={460}
      />
    </div>
  );
}
