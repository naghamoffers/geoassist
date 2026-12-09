const service = require('../services/interventionService');

/**
 * GET /api/statistiques/secteurs?debut=...&fin=... — client uniquement.
 * Bornes de période (ISO) et indicateurs du client connecté, par secteur.
 */
async function parSecteur(req, res, next) {
  try {
    const { debut, fin } = req.query || {};
    if (debut && Number.isNaN(Date.parse(debut))) {
      return res.status(400).json({ erreur: 'La date de début est invalide.' });
    }
    if (fin && Number.isNaN(Date.parse(fin))) {
      return res.status(400).json({ erreur: 'La date de fin est invalide.' });
    }
    const statistiques = await service.statistiquesParSecteur(req.user._id, debut, fin);
    return res.json({ statistiques });
  } catch (err) {
    return next(err);
  }
}

module.exports = { parSecteur };
