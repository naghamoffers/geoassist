const mongoose = require('mongoose');
const Intervention = require('../models/Intervention');
const { conflict, notFound } = require('../utils/errors');
const { distanceKm } = require('../utils/geo');

const RAYON_MIN_KM = 0.1;
const RAYON_MAX_KM = 50;
const LIMITE_PROCHES = 5;

// Transitions autorisées du cycle de vie.
// À prendre en charge → Affectée (prise en charge) → En cours → Terminée.
const TRANSITIONS = {
  affectee: ['en_cours'],
  en_cours: ['terminee'],
};

function validerRayon(rayonKm) {
  const rayon = Number(rayonKm);
  if (!Number.isFinite(rayon) || rayon < RAYON_MIN_KM || rayon > RAYON_MAX_KM) {
    throw conflict(`Le rayon doit être entre ${RAYON_MIN_KM} et ${RAYON_MAX_KM} km.`);
  }
  return rayon;
}

/**
 * Éligibilité d'un technicien pour chercher ou prendre une demande :
 * disponible, position connue, aucune mission active (affectée ou en cours).
 * Une indisponibilité n'interrompt pas une mission déjà prise (elle n'est
 * vérifiée qu'au moment de chercher / prendre une nouvelle demande).
 */
async function verifierEligibilite(technicien) {
  if (!technicien.disponible) {
    throw conflict('Le technicien est indisponible.');
  }
  if (!technicien.location || !Array.isArray(technicien.location.coordinates)) {
    throw conflict('La position du technicien est manquante.');
  }
  const missionActive = await Intervention.findOne({
    technicien: technicien._id,
    statut: { $in: ['affectee', 'en_cours'] },
  }).lean();
  if (missionActive) {
    throw conflict('Le technicien a déjà une mission active.');
  }
}

/** Vérifie que l'intervention est dans le rayon du technicien (à vol d'oiseau). */
function verifierRayon(technicien, intervention, rayonKm) {
  const d = distanceKm(technicien.location.coordinates, intervention.location.coordinates);
  if (d > rayonKm) {
    throw conflict(`Intervention hors rayon : ${d.toFixed(2)} km (rayon ${rayonKm} km).`);
  }
  return d;
}

/**
 * Prépare la mise à jour d'une prise en charge valide : statut, technicien
 * et entrée d'historique, dans une seule écriture. Fonction pure (testable
 * sans base de données) — c'est elle que les tests unitaires vérifient.
 */
function construirePriseEnCharge(technicien, date = new Date()) {
  return {
    $set: { statut: 'affectee', technicien: technicien._id },
    $push: { historique: { statut: 'affectee', acteur: technicien._id, date } },
  };
}

/**
 * Prise en charge : revérifie l'éligibilité, le rayon et le statut.
 * La mise à jour atomique (filtre statut = a_prendre ET technicien = null)
 * garantit qu'une seule prise en charge concurrente aboutit.
 */
async function priseEnCharge(interventionId, technicien, rayonKm) {
  await verifierEligibilite(technicien);
  const intervention = await Intervention.findById(interventionId);
  if (!intervention) throw notFound('Intervention introuvable.');
  if (intervention.statut !== 'a_prendre') {
    throw conflict("L'intervention n'est plus à prendre en charge.");
  }
  verifierRayon(technicien, intervention, rayonKm);
  const miseAJour = await Intervention.findOneAndUpdate(
    { _id: interventionId, statut: 'a_prendre', technicien: null },
    construirePriseEnCharge(technicien),
    { new: true }
  );
  if (!miseAJour) {
    throw conflict("L'intervention vient d'être prise en charge par un autre technicien.");
  }
  return miseAJour;
}

/** Une transition est-elle autorisée depuis le statut actuel ? */
function transitionAutorisee(statutActuel, statutCible) {
  return (TRANSITIONS[statutActuel] || []).includes(statutCible);
}

/**
 * Changement de statut par le technicien affecté (en_cours puis terminee).
 * Transition invalide → 409. La clôture enregistre sa date et libère le
 * technicien (il n'a plus de mission active).
 */
async function changerStatut(intervention, technicien, statutCible, date = new Date()) {
  if (!intervention.technicien || String(intervention.technicien) !== String(technicien._id)) {
    throw conflict("Seul le technicien affecté peut modifier le statut de cette intervention.");
  }
  if (!transitionAutorisee(intervention.statut, statutCible)) {
    throw conflict(`Transition invalide : ${intervention.statut} → ${statutCible}.`);
  }
  const miseAJour = { statut: statutCible };
  if (statutCible === 'terminee') miseAJour.dateCloture = date;
  const resultat = await Intervention.findOneAndUpdate(
    { _id: intervention._id, statut: intervention.statut },
    { $set: miseAJour, $push: { historique: { statut: statutCible, acteur: technicien._id, date } } },
    { new: true }
  );
  if (!resultat) throw conflict("Le statut de l'intervention a changé entre-temps.");
  return resultat;
}

/**
 * Agrégation de proximité (obligatoire) : $geoNear en première étape,
 * distance maximale = rayon choisi, exclusion des interventions affectées /
 * en cours / terminées, limite 5, distances converties en kilomètres.
 * Renvoie id, titre, nom du site, secteur et distance à vol d'oiseau.
 */
async function rechercherProches(technicien, rayonKm) {
  const [longitude, latitude] = technicien.location.coordinates;
  const pipeline = [
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [longitude, latitude] },
        distanceField: 'distanceMetres',
        maxDistance: rayonKm * 1000,
        spherical: true,
        query: { statut: 'a_prendre' },
      },
    },
    { $limit: LIMITE_PROCHES },
    { $lookup: { from: 'sites', localField: 'site', foreignField: '_id', as: 'siteDoc' } },
    { $unwind: '$siteDoc' },
    { $lookup: { from: 'secteurs', localField: 'secteur', foreignField: '_id', as: 'secteurDoc' } },
    { $unwind: '$secteurDoc' },
    {
      // Informations limitées avant prise en charge (cahier des charges) :
      // id, titre, nom du site, secteur et distance — jamais la description
      // ni l'adresse du site.
      $project: {
        _id: 1,
        titre: 1,
        nomSite: '$siteDoc.nom',
        secteur: '$secteurDoc.libelle',
        codeSecteur: '$secteurDoc.code',
        distanceKm: { $round: [{ $divide: ['$distanceMetres', 1000] }, 2] },
        location: 1,
        createdAt: 1,
      },
    },
  ];
  return Intervention.aggregate(pipeline);
}

/**
 * Agrégation des statistiques du client (obligatoire) : pour la période
 * choisie, par secteur, total des interventions du client, nombre de
 * terminées et délai moyen (minutes) entre signalement et clôture — calculé
 * uniquement sur les terminées (null si aucune clôture). Les secteurs
 * inactifs ayant des interventions sur la période sont inclus.
 */
async function statistiquesParSecteur(clientId, debut, fin) {
  const match = { client: new mongoose.Types.ObjectId(clientId) };
  if (debut || fin) {
    match.createdAt = {};
    if (debut) match.createdAt.$gte = new Date(debut);
    if (fin) match.createdAt.$lte = new Date(fin);
  }
  const pipeline = [
    { $match: match },
    {
      $group: {
        _id: '$secteur',
        total: { $sum: 1 },
        terminees: { $sum: { $cond: [{ $eq: ['$statut', 'terminee'] }, 1, 0] } },
        delaiMoyenMinutes: {
          $avg: {
            $cond: [
              { $eq: ['$statut', 'terminee'] },
              { $divide: [{ $subtract: ['$dateCloture', '$createdAt'] }, 60000] },
              null,
            ],
          },
        },
      },
    },
    { $lookup: { from: 'secteurs', localField: '_id', foreignField: '_id', as: 'secteurDoc' } },
    { $unwind: '$secteurDoc' },
    {
      $project: {
        _id: 0,
        secteurId: '$_id',
        code: '$secteurDoc.code',
        libelle: '$secteurDoc.libelle',
        actif: '$secteurDoc.actif',
        total: 1,
        terminees: 1,
        delaiMoyenMinutes: { $round: ['$delaiMoyenMinutes', 1] },
      },
    },
    { $sort: { libelle: 1 } },
  ];
  return Intervention.aggregate(pipeline);
}

module.exports = {
  RAYON_MIN_KM,
  RAYON_MAX_KM,
  LIMITE_PROCHES,
  TRANSITIONS,
  validerRayon,
  verifierEligibilite,
  verifierRayon,
  construirePriseEnCharge,
  priseEnCharge,
  transitionAutorisee,
  changerStatut,
  rechercherProches,
  statistiquesParSecteur,
};
