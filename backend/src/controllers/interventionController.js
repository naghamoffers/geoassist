const Intervention = require('../models/Intervention');
const Site = require('../models/Site');
const { badRequest, forbidden, notFound } = require('../utils/errors');
const service = require('../services/interventionService');

const POPULATE_DETAIL = [
  { path: 'site', select: 'nom adresse location' },
  { path: 'secteur', select: 'code libelle actif' },
  { path: 'client', select: 'nom email' },
  { path: 'technicien', select: 'nom email' },
  { path: 'notes.auteur', select: 'nom' },
  { path: 'historique.acteur', select: 'nom' },
];

/** Le client accède à ses interventions, le technicien à ses missions. */
function filtreParRole(utilisateur) {
  return utilisateur.role === 'client' ? { client: utilisateur._id } : { technicien: utilisateur._id };
}

/** GET /api/interventions — filtres combinables par statut et secteur. */
async function lister(req, res, next) {
  try {
    const filtre = filtreParRole(req.user);
    if (req.query.statut) filtre.statut = req.query.statut;
    if (req.query.secteur) filtre.secteur = req.query.secteur;
    const interventions = await Intervention.find(filtre)
      .populate('site', 'nom adresse')
      .populate('secteur', 'code libelle')
      .populate('technicien', 'nom')
      .sort({ createdAt: -1 });
    return res.json({ interventions });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/interventions — le client signale une panne sur un de ses sites
 * en secteur actif. Le serveur enregistre l'auteur, la date et le statut
 * initial, et copie la position du site dans l'intervention. Renvoie 201.
 */
async function creer(req, res, next) {
  try {
    const { titre, description, site: siteId } = req.body || {};
    if (!titre || !description) throw badRequest('Le titre et la description sont obligatoires.');
    const site = await Site.findById(siteId).populate('secteur');
    if (!site) throw notFound('Site introuvable.');
    if (String(site.client) !== String(req.user._id)) {
      throw forbidden("Ce site n'appartient pas à votre compte.");
    }
    if (!site.secteur.actif) {
      throw badRequest('Le secteur de ce site est inactif : aucun nouveau signalement possible.');
    }
    const intervention = await Intervention.create({
      titre,
      description,
      client: req.user._id,
      site: site._id,
      secteur: site.secteur._id,
      location: site.location, // copie de la position du site
      statut: 'a_prendre',
      historique: [{ statut: 'a_prendre', acteur: req.user._id, date: new Date() }],
    });
    await intervention.populate(POPULATE_DETAIL);
    return res.status(201).json({ intervention });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/interventions/proches?rayon=5 — technicien disponible uniquement.
 * Retourne jusqu'à cinq demandes avec une projection limitée (id, titre,
 * nom du site, secteur, distance). Le rayon est validé (0,1 à 50 km).
 */
async function proches(req, res, next) {
  try {
    await service.verifierEligibilite(req.user);
    const rayon = service.validerRayon(req.query.rayon ?? 10);
    const resultats = await service.rechercherProches(req.user, rayon);
    return res.json({ rayonKm: rayon, resultats });
  } catch (err) {
    return next(err);
  }
}

/** GET /api/interventions/:id — client auteur ou technicien affecté. */
async function detail(req, res, next) {
  try {
    const intervention = await Intervention.findById(req.params.id).populate(POPULATE_DETAIL);
    if (!intervention) throw notFound('Intervention introuvable.');
    const estClient = String(intervention.client._id) === String(req.user._id);
    const estTechnicien =
      intervention.technicien && String(intervention.technicien._id) === String(req.user._id);
    if (!estClient && !estTechnicien) {
      throw forbidden("Vous n'êtes pas participant à cette intervention.");
    }
    return res.json({ intervention });
  } catch (err) {
    return next(err);
  }
}

/** PATCH /api/interventions/:id/prise-en-charge — technicien disponible. */
async function prendreEnCharge(req, res, next) {
  try {
    const rayon = service.validerRayon(req.body?.rayon ?? 50);
    const intervention = await service.priseEnCharge(req.params.id, req.user, rayon);
    await intervention.populate(POPULATE_DETAIL);
    return res.json({ intervention });
  } catch (err) {
    return next(err);
  }
}

/** PATCH /api/interventions/:id/statut — technicien affecté, cible en_cours ou terminee. */
async function changerStatut(req, res, next) {
  try {
    const { statut } = req.body || {};
    if (!['en_cours', 'terminee'].includes(statut)) {
      throw badRequest("Le statut cible doit être 'en_cours' ou 'terminee'.");
    }
    const intervention = await Intervention.findById(req.params.id);
    if (!intervention) throw notFound('Intervention introuvable.');
    const resultat = await service.changerStatut(intervention, req.user, statut);
    await resultat.populate(POPULATE_DETAIL);
    return res.json({ intervention: resultat });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/interventions/:id/notes — client auteur ou technicien affecté.
 * Texte de 1 à 1000 caractères, avant la clôture. Renvoie 201.
 */
async function ajouterNote(req, res, next) {
  try {
    const { texte } = req.body || {};
    if (typeof texte !== 'string' || texte.trim().length < 1) {
      throw badRequest('La note ne peut pas être vide.');
    }
    if (texte.trim().length > 1000) {
      throw badRequest('La note ne peut pas dépasser 1000 caractères.');
    }
    const intervention = await Intervention.findById(req.params.id);
    if (!intervention) throw notFound('Intervention introuvable.');
    const estClient = String(intervention.client) === String(req.user._id);
    const estTechnicien =
      intervention.technicien && String(intervention.technicien) === String(req.user._id);
    if (!estClient && !estTechnicien) {
      throw forbidden("Vous n'êtes pas participant à cette intervention.");
    }
    if (intervention.statut === 'terminee') {
      throw badRequest("L'intervention est clôturée : aucune note ne peut être ajoutée.");
    }
    intervention.notes.push({ texte: texte.trim(), auteur: req.user._id, date: new Date() });
    await intervention.save();
    await intervention.populate(POPULATE_DETAIL);
    return res.status(201).json({ intervention });
  } catch (err) {
    return next(err);
  }
}

module.exports = { lister, creer, proches, detail, prendreEnCharge, changerStatut, ajouterNote };
