import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, formaterDate } from '../api/client';
import { libelleSecteur, useLangue } from '../i18n';
import { useAuth } from '../context/AuthContext';
import GeoMap from '../components/GeoMap';
import {
  BadgeStatut, EtatVide, Icone, Isole, ModaleConfirmation, Squelettes, initiales, useToast,
} from '../components/ui';

const versLeaflet = (location) => [location.coordinates[1], location.coordinates[0]];

const ETAPES_CYCLE = [
  { statut: 'a_prendre', icone: Icone.main(17) },
  { statut: 'affectee', icone: Icone.personne(17) },
  { statut: 'en_cours', icone: Icone.lecture(16) },
  { statut: 'terminee', icone: Icone.drapeau(16) },
];

export default function InterventionDetail() {
  const { t, langue } = useLangue();
  const { id } = useParams();
  const { utilisateur } = useAuth();
  const toast = useToast();
  const [intervention, setIntervention] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  /* Statut HTTP de l'erreur de chargement du détail (403 = pas participant). */
  const [statutErreur, setStatutErreur] = useState(null);
  const [note, setNote] = useState('');
  const [erreurNote, setErreurNote] = useState('');
  const [envoiNote, setEnvoiNote] = useState(false);
  const [aConfirmer, setAConfirmer] = useState(null);
  const [actionEnCours, setActionEnCours] = useState(false);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur('');
    setStatutErreur(null);
    try {
      const res = await api(`/interventions/${id}`);
      setIntervention(res.intervention);
    } catch (err) {
      setErreur(err.message);
      setStatutErreur(err.status ?? null);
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
      setErreurNote(t('detail.errNoteVide'));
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
      toast.succes(t('detail.noteAjoutee'));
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
      toast.succes(aConfirmer.statut === 'terminee' ? t('missions.termineeToast') : t('missions.demarreeToast'));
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
        <span className="sr-only">{t('detail.chargement')}</span>
        <Squelettes nombre={3} />
      </>
    );
  }
  if (erreur && !intervention) {
    /* 403 : l'utilisateur n'est pas participant (ni client auteur, ni
       technicien affecté) — réessayer ne changera rien, seul le retour
       vers son espace a du sens. Erreur réseau/serveur : réessayer
       peut réussir, on garde les deux actions. */
    const accesRefuse = statutErreur === 403;
    const estTechnicien = utilisateur?.role === 'technicien';
    return (
      <EtatVide
        vert={estTechnicien}
        icone={Icone.alerte(34)}
        titre={t('detail.impossible')}
        texte={accesRefuse ? t('detail.nonParticipant') : erreur}
        action={
          <div className="groupe-boutons" style={{ justifyContent: 'center', marginTop: 0 }}>
            <Link
              to={utilisateur?.role === 'client' ? '/client' : '/technicien'}
              className={`btn ${estTechnicien ? 'vert' : ''}`}
            >
              {Icone.flecheRetour(17)} {t('commun.retour')}
            </Link>
            {!accesRefuse ? (
              <button type="button" className="btn secondaire" onClick={charger}>
                {t('detail.reessayer')}
              </button>
            ) : null}
          </div>
        }
      />
    );
  }
  if (!intervention) {
    return (
      <EtatVide
        icone={Icone.recherche(34)}
        titre={t('detail.introuvable')}
        texte={t('detail.introuvableTexte')}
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
        {Icone.flecheRetour(17)} {t('commun.retour')}
      </Link>

      <section className="hero-intervention">
        <div className="ligne-meta" style={{ margin: 0 }}>
          <BadgeStatut statut={intervention.statut} />
          <span className="chip-secteur">{libelleSecteur(langue, intervention.secteur?.code, intervention.secteur?.libelle)}</span>
          <span className="meta" style={{ color: '#cbd5e1' }}>
            {Icone.batiment(15)} <Isole>{intervention.site?.nom}</Isole>
          </span>
        </div>
        <h1><Isole>{intervention.titre}</Isole></h1>
        <p className="description"><Isole>{intervention.description}</Isole></p>
        <p className="meta">
          {Icone.personne(15)} {t('detail.client', { nom: '' })}<Isole>{intervention.client?.nom}</Isole>
          {' · '}{t('detail.signaleeLe', { date: formaterDate(intervention.createdAt, langue) })}
          {intervention.technicien ? (
            <>{' · '}{t('detail.technicien', { nom: '' })}<Isole>{intervention.technicien.nom}</Isole></>
          ) : (
            ` · ${t('detail.aucunTechnicien')}`
          )}
          {intervention.dateCloture
            ? ` · ${t('detail.clotureeLe', { date: formaterDate(intervention.dateCloture, langue) })}`
            : ''}
        </p>

        <div className="progression" aria-label={t('detail.avancement')}>
          {ETAPES_CYCLE.map((etape, i) => (
            <div
              key={etape.statut}
              className={`etape-cycle ${i < indexEtape ? 'fait' : ''} ${i === indexEtape ? 'actuelle' : ''}`}
            >
              <span className="rond">
                {i < indexEtape ? Icone.coche(16) : etape.icone}
              </span>
              <span className="libelle">{t(`statut.${etape.statut}`)}</span>
            </div>
          ))}
        </div>
      </section>

      {erreur ? (
        <p className="erreur">{Icone.alerte(19)}<span>{erreur}</span></p>
      ) : null}

      <div className="grille-60">
        <div className="panneau">
          <h2 className="titre-section" style={{ marginTop: 0 }}>{t('detail.journalHistorique')}</h2>

          <h3 style={{ margin: '6px 0 10px' }}>{t('detail.historique')}</h3>
          <ul className="chronologie">
            {intervention.historique.map((h, i) => (
              <li
                key={i}
                className={h.statut === 'terminee' ? 'termine' : ''}
                style={{ '--i': i }}
              >
                <strong>{t(`statut.${h.statut}`)}</strong> — <Isole>{h.acteur?.nom || '—'}</Isole>
                <br />
                <span className="quand">{formaterDate(h.date, langue)}</span>
              </li>
            ))}
          </ul>

          <h3 style={{ margin: '22px 0 4px' }}>{t('detail.notes', { nombre: intervention.notes.length })}</h3>
          {intervention.notes.length === 0 ? (
            <p className="meta" style={{ padding: '10px 0' }}>
              {t('detail.aucuneNote')}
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
                  <p><Isole>{n.texte}</Isole></p>
                  <p className="meta">
                    <Isole>{n.auteur?.nom || '—'}</Isole> · {formaterDate(n.date, langue)}
                  </p>
                </div>
              </div>
            ))
          )}

          {estOuverte ? (
            <form className="formulaire" onSubmit={ajouterNote} noValidate style={{ marginTop: 18 }}>
              <label>{t('detail.ajouterObservation')}</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('detail.notePlaceholder')}
                maxLength={1000}
                className={erreurNote ? 'invalide' : ''}
              />
              <p className={`compteur-caracteres ${note.length > 900 ? 'presque' : ''}`}>
                {note.length}/1000 {t('commun.caracteres')}
              </p>
              {erreurNote ? <p className="erreur-champ">{erreurNote}</p> : null}
              <div className="groupe-boutons">
                <button type="submit" className="btn" disabled={envoiNote}>
                  {envoiNote ? <span className="spinner" /> : Icone.envoi(16)}
                  {envoiNote ? t('detail.ajout') : t('detail.ajouterNote')}
                </button>
              </div>
            </form>
          ) : (
            <p className="alerte">
              {Icone.info(19)}
              <span>{t('detail.clotureeJournal')}</span>
            </p>
          )}
        </div>

        <div>
          <h2 className="titre-section" style={{ marginTop: 0 }}>{t('detail.localisation')}</h2>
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
            {Icone.epingle(15)} {t('detail.adresseSite', { adresse: '' })}<Isole>{intervention.site?.adresse}</Isole>
          </p>
        </div>
      </div>

      {estTechnicienAffecte && estOuverte ? (
        <div className="barre-action">
          <span className="texte">
            {intervention.statut === 'affectee'
              ? t('detail.pretCommencer')
              : t('detail.travailTermine')}
            <small>
              {intervention.statut === 'affectee'
                ? t('detail.demarrerQuand')
                : t('detail.cloturerLibre')}
            </small>
          </span>
          {intervention.statut === 'affectee' ? (
            <button
              type="button"
              className="btn vert"
              onClick={() =>
                setAConfirmer({
                  statut: 'en_cours',
                  question: t('detail.demarrerQuestion'),
                  texte: t('detail.demarrerTexte'),
                  libelle: t('missions.demarrer'),
                })
              }
            >
              {Icone.lecture(17)} {t('missions.demarrer')}
            </button>
          ) : null}
          {intervention.statut === 'en_cours' ? (
            <button
              type="button"
              className="btn vert"
              onClick={() =>
                setAConfirmer({
                  statut: 'terminee',
                  question: t('detail.terminerQuestion'),
                  texte: t('detail.terminerTexte'),
                  libelle: t('missions.terminer'),
                })
              }
            >
              {Icone.drapeau(17)} {t('missions.terminer')}
            </button>
          ) : null}
        </div>
      ) : null}

      <ModaleConfirmation
        ouverte={Boolean(aConfirmer)}
        vert
        titre={aConfirmer?.question || ''}
        texte={aConfirmer?.texte || ''}
        libelleConfirmer={aConfirmer?.libelle || t('commun.confirmer')}
        enCours={actionEnCours}
        onConfirmer={confirmerStatut}
        onAnnuler={() => setAConfirmer(null)}
      />
    </div>
  );
}
