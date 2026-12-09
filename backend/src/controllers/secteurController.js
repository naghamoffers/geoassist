const Secteur = require('../models/Secteur');

/** GET /api/secteurs — catalogue, filtre facultatif sur les secteurs actifs. */
async function lister(req, res, next) {
  try {
    const filtre = {};
    if (req.query.actifs === 'true') filtre.actif = true;
    const secteurs = await Secteur.find(filtre).sort({ libelle: 1 });
    return res.json({ secteurs });
  } catch (err) {
    return next(err);
  }
}

module.exports = { lister };
