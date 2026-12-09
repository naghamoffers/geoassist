import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, LIBELLES_STATUT, formaterDate } from '../api/client';
import { useAuth } from '../context/AuthContext';
import GeoMap from '../components/GeoMap';
import {
  BadgeStatut, EtatVide, Icone, ModaleConfirmation, Squelettes, initiales, useToast,
} from '../components/ui';

const versLeaflet = (location) => [location.coordinates[1], location.coordinates[0]];

const ETAPES_CYCLE = [
  { statut: 'a_prendre', icone: Icone.main(17) },
  { statut: 'affectee', icone: Icone.personne(17) },
  { statut: 'en_cours', icone: Icone.lecture(16) },
  { statut: 'terminee', icone: Icone.drapeau(16) },
];

export default function InterventionDetail() {
  const { id } = useParams();
  const { utilisateur } = useAuth();
  const toast = useToast();
  const [intervention, setIntervention] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [note, setNote] = useState('');
  const [erreurNote, setErreurNote] = useState('');
  const [envoiNote, setEnvoiNote] = useState(false);
  const [aConfirmer, setAConfirmer] = useState(null);
  const [actionEnCours, setActionEnCours] = useState(false);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur('');
    try {
      const res = await api(`/interventions/${id}`);
      setIntervention(res.intervention);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  }, [id]);

  useEffect(() => {
    charger();
  }, [charger]);

  const ajouterNote = async (e) => {
    e.preventDefault();
    setErreur('');
    if (!note.trim()) {
      setErreurNote('Écrivez une observation avant de l’ajouter au journal.');
      return;
    }
    setErreurNote('');
    setEnvoiNote(true);
    try {
      const res = await api(`/interventions/${id}/notes`, {
        method: 'POST',
        body: { texte: note.trim() },
      });
      setIntervention(res.intervention);
      setNote('');
      toast.succes('Note ajoutée au journal.');
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoiNote(false);
    }
  };

  const confirmerStatut = async () => {
    if (!aConfirmer) return;
    setActionEnCours(true);
    setErreur('');
    try {
      const res = await api(`/interventions/${id}/statut`, {
        method: 'PATCH',
        body: { statut: aConfirmer.statut },
      });
      setIntervention(res.intervention);
      toast.succes(aConfirmer.statut === 'terminee' ? 'Mission terminée.' : 'Mission démarrée.');
      setAConfirmer(null);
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
        <span className="sr-only">Chargement de l’intervention…</span>
        <Squelettes nombre={3} />
      </>
    );
  }
  if (erreur && !intervention) {
    return (
      <EtatVide
        icone={Icone.alerte(34)}
        titre="Impossible d’afficher cette intervention"
        texte={erreur}
        action={
          <button type="button" className="btn" onClick={charger}>
            Réessayer
          </button>
        }
      />
    );
  }
  if (!intervention) {
    return (
      <EtatVide
        icone={Icone.recherche(34)}
        titre="Intervention introuvable."
        texte="Elle a peut-être été supprimée ou le lien est incorrect."
      />
    );
  }

  const estTechnicienAffecte =
    utilisateur?.role === 'technicien' && intervention.technicien?._id === utilisateur._id;
  const estOuverte = intervention.statut !== 'terminee';
  const indexEtape = ETAPES_CYCLE.findIndex((e) => e.statut === intervention.statut);

  return (
    <div>
      <Link to={utilisateur?.role === 'client' ? '/client' : '/technicien'} className="lien-retour">
        {Icone.flecheRetour(17)} Retour
      </Link>

      <section className="hero-intervention">
        <div className="ligne-meta" style={{ margin: 0 }}>
          <BadgeStatut statut={intervention.statut} />
          <span className="chip-secteur">{intervention.secteur?.libelle}</span>
          <span className="meta" style={{ color: '#cbd5e1' }}>
            {Icone.batiment(15)} {intervention.site?.nom}
          </span>
        </div>
        <h1>{intervention.titre}</h1>
        <p className="description">{intervention.description}</p>
        <p className="meta">
          {Icone.personne(15)} Client : {intervention.client?.nom}
          {' · '}Signalée le {formaterDate(intervention.createdAt)}
          {intervention.technicien
            ? ` · Technicien : ${intervention.technicien.nom}`
            : ' · Aucun technicien affecté'}
          {intervention.dateCloture
            ? ` · Clôturée le ${formaterDate(intervention.dateCloture)}`
            : ''}
        </p>

        <div className="progression" aria-label="Avancement de l’intervention">
          {ETAPES_CYCLE.map((etape, i) => (
            <div
              key={etape.statut}
              className={`etape-cycle ${i < indexEtape ? 'fait' : ''} ${i === indexEtape ? 'actuelle' : ''}`}
            >
              <span className="rond">
                {i < indexEtape ? Icone.coche(16) : etape.icone}
              </span>
              <span className="libelle">{LIBELLES_STATUT[etape.statut]}</span>
            </div>
          ))}
        </div>
      </section>

      {erreur ? (
        <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
      ) : null}

      <div className="grille-60">
        <div className="panneau">
          <h2 className="titre-section" style={{ marginTop: 0 }}>Journal et historique</h2>

          <h3 style={{ margin: '6px 0 10px' }}>Historique des statuts</h3>
          <ul className="chronologie">
            {intervention.historique.map((h, i) => (
              <li
                key={i}
                className={h.statut === 'terminee' ? 'termine' : ''}
                style={{ '--i': i }}
              >
                <strong>{LIBELLES_STATUT[h.statut]}</strong> — {h.acteur?.nom || '—'}
                <br />
                <span className="quand">{formaterDate(h.date)}</span>
              </li>
            ))}
          </ul>

          <h3 style={{ margin: '22px 0 4px' }}>Notes ({intervention.notes.length})</h3>
          {intervention.notes.length === 0 ? (
            <p className="meta" style={{ padding: '10px 0' }}>
              Aucune note pour le moment.
            </p>
          ) : (
            intervention.notes.map((n, i) => (
              <div className="note-bulle" key={n._id} style={{ '--i': i }}>
                <span
                  className={`avatar ${n.auteur?._id === intervention.technicien?._id ? 'vert' : ''}`}
                >
                  {initiales(n.auteur?.nom)}
                </span>
                <div className="bulle">
                  <p>{n.texte}</p>
                  <p className="meta">
                    {n.auteur?.nom || '—'} · {formaterDate(n.date)}
                  </p>
                </div>
              </div>
            ))
          )}

          {estOuverte ? (
            <form className="formulaire" onSubmit={ajouterNote} noValidate style={{ marginTop: 18 }}>
              <label>Ajouter une observation (1 à 1000 caractères)</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex. : Je passe demain matin avec la pièce de rechange…"
                maxLength={1000}
                className={erreurNote ? 'invalide' : ''}
              />
              <p className={`compteur-caracteres ${note.length > 900 ? 'presque' : ''}`}>
                {note.length}/1000 caractères
              </p>
              {erreurNote ? <p className="erreur-champ">{erreurNote}</p> : null}
              <div className="groupe-boutons">
                <button type="submit" className="btn" disabled={envoiNote}>
                  {envoiNote ? <span className="spinner" /> : Icone.envoi(16)}
                  {envoiNote ? 'Ajout…' : 'Ajouter la note'}
                </button>
              </div>
            </form>
          ) : (
            <p className="alerte">
              {Icone.info(19)}
              <span>Intervention clôturée : le journal reste consultable, sans nouvelle note.</span>
            </p>
          )}
        </div>

        <div>
          <h2 className="titre-section" style={{ marginTop: 0 }}>Localisation</h2>
          <GeoMap
            centre={versLeaflet(intervention.location)}
            marqueurs={[
              {
                id: intervention._id,
                position: versLeaflet(intervention.location),
                popup: `${intervention.site?.nom || ''} — ${intervention.titre}`,
              },
            ]}
            hauteur={380}
          />
          <p className="meta" style={{ marginTop: 12 }}>
            {Icone.epingle(15)} Adresse du site : {intervention.site?.adresse}
          </p>
        </div>
      </div>

      {estTechnicienAffecte && estOuverte ? (
        <div className="barre-action">
          <span className="texte">
            {intervention.statut === 'affectee'
              ? 'Prêt à commencer ?'
              : 'Le travail est terminé ?'}
            <small>
              {intervention.statut === 'affectee'
                ? 'Démarrez la mission quand vous êtes sur place.'
                : 'Clôturez la mission pour redevenir libre.'}
            </small>
          </span>
          {intervention.statut === 'affectee' ? (
            <button
              type="button"
              className="btn vert"
              onClick={() =>
                setAConfirmer({
                  statut: 'en_cours',
                  question: 'Démarrer cette mission ?',
                  texte: 'L’intervention passera « En cours » et le client le verra dans son suivi.',
                  libelle: 'Démarrer la mission',
                })
              }
            >
              {Icone.lecture(17)} Démarrer la mission
            </button>
          ) : null}
          {intervention.statut === 'en_cours' ? (
            <button
              type="button"
              className="btn vert"
              onClick={() =>
                setAConfirmer({
                  statut: 'terminee',
                  question: 'Terminer cette mission ?',
                  texte: 'L’intervention sera clôturée avec la date du jour. Le journal restera consultable.',
                  libelle: 'Terminer la mission',
                })
              }
            >
              {Icone.drapeau(17)} Terminer la mission
            </button>
          ) : null}
        </div>
      ) : null}

      <ModaleConfirmation
        ouverte={Boolean(aConfirmer)}
        vert
        titre={aConfirmer?.question || ''}
        texte={aConfirmer?.texte || ''}
        libelleConfirmer={aConfirmer?.libelle || 'Confirmer'}
        enCours={actionEnCours}
        onConfirmer={confirmerStatut}
        onAnnuler={() => setAConfirmer(null)}
      />
    </div>
  );
}
