const Site = require('../models/Site');
const Secteur = require('../models/Secteur');
const Intervention = require('../models/Intervention');
const { badRequest, forbidden, notFound } = require('../utils/errors');
const { validerPoint, normaliserPoint } = require('../utils/geo');

/** GET /api/sites — sites du compte connecté. */
async function lister(req, res, next) {
  try {
    const sites = await Site.find({ client: req.user._id })
      .populate('secteur', 'code libelle actif')
      .sort({ createdAt: -1 });
    return res.json({ sites });
  } catch (err) {
    return next(err);
  }
}

/** POST /api/sites — nom, adresse, secteur actif et point GeoJSON. */
async function creer(req, res, next) {
  try {
    const { nom, adresse, secteur: secteurId, location } = req.body || {};
    if (!nom || !adresse) throw badRequest('Le nom et l’adresse sont obligatoires.');
    const erreurPoint = validerPoint(location);
    if (erreurPoint) throw badRequest(erreurPoint);
    const secteur = await Secteur.findById(secteurId);
    if (!secteur) throw badRequest('Secteur introuvable.');
    if (!secteur.actif) throw badRequest('Seuls les secteurs actifs peuvent être choisis pour un nouveau site.');
    const site = await Site.create({
      nom,
      adresse,
      client: req.user._id, // le serveur déduit le propriétaire de la session
      secteur: secteur._id,
      location: normaliserPoint(location),
    });
    await site.populate('secteur', 'code libelle actif');
    return res.status(201).json({ site });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/sites/:id — modification des champs autorisés.
 * Le nom et l'adresse restent modifiables ; le point et le secteur sont
 * figés dès le premier signalement (règle métier du cahier des charges).
 */
async function modifier(req, res, next) {
  try {
    const site = await Site.findById(req.params.id);
    if (!site) throw notFound('Site introuvable.');
    if (String(site.client) !== String(req.user._id)) {
      throw forbidden("Ce site n'appartient pas à votre compte.");
    }
    const { nom, adresse, secteur: secteurId, location } = req.body || {};
    const aUnSignalement = await Intervention.exists({ site: site._id });
    if ((secteurId || location) && aUnSignalement) {
      throw badRequest('Le point et le secteur sont figés dès le premier signalement.');
    }
    if (nom !== undefined) site.nom = nom;
    if (adresse !== undefined) site.adresse = adresse;
    if (secteurId !== undefined) {
      const secteur = await Secteur.findById(secteurId);
      if (!secteur) throw badRequest('Secteur introuvable.');
      if (!secteur.actif) throw badRequest('Seuls les secteurs actifs peuvent être choisis.');
      site.secteur = secteur._id;
    }
    if (location !== undefined) {
      const erreurPoint = validerPoint(location);
      if (erreurPoint) throw badRequest(erreurPoint);
      site.location = normaliserPoint(location);
    }
    await site.save();
    await site.populate('secteur', 'code libelle actif');
    return res.json({ site });
  } catch (err) {
    return next(err);
  }
}

module.exports = { lister, creer, modifier };
