const User = require('../models/User');
const { badRequest } = require('../utils/errors');
const { validerPoint, normaliserPoint } = require('../utils/geo');

/**
 * PATCH /api/techniciens/me/position — point GeoJSON et horodatage.
 * Le serveur enregistre le point et l'horodatage ensemble.
 */
async function majPosition(req, res, next) {
  try {
    const { location } = req.body || {};
    const erreurPoint = validerPoint(location);
    if (erreurPoint) throw badRequest(erreurPoint);
    const utilisateur = await User.findByIdAndUpdate(
      req.user._id,
      { location: normaliserPoint(location), dateMajPosition: new Date() },
      { new: true }
    );
    return res.json({ utilisateur });
  } catch (err) {
    return next(err);
  }
}

/** PATCH /api/techniciens/me/disponibilite — valeur booléenne de disponibilité. */
async function majDisponibilite(req, res, next) {
  try {
    const { disponible } = req.body || {};
    if (typeof disponible !== 'boolean') {
      throw badRequest('La disponibilité doit être un booléen.');
    }
    const utilisateur = await User.findByIdAndUpdate(
      req.user._id,
      { disponible },
      { new: true }
    );
    return res.json({ utilisateur });
  } catch (err) {
    return next(err);
  }
}

module.exports = { majPosition, majDisponibilite };
