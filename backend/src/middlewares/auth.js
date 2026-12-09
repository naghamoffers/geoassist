const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { secretJwt } = require('../config/jwt');
const { unauthorized, forbidden } = require('../utils/errors');

/** Vérifie le JWT (en-tête Authorization: Bearer <token>) et charge l'utilisateur. */
async function authentifier(req, res, next) {
  try {
    const entete = req.headers.authorization || '';
    const token = entete.startsWith('Bearer ') ? entete.slice(7) : null;
    if (!token) throw unauthorized('Session absente : veuillez vous connecter.');

    let payload;
    try {
      payload = jwt.verify(token, secretJwt());
    } catch (e) {
      throw unauthorized('Session expirée ou invalide : veuillez vous reconnecter.');
    }

    const utilisateur = await User.findById(payload.id);
    if (!utilisateur) throw unauthorized('Compte introuvable.');
    req.user = utilisateur;
    return next();
  } catch (err) {
    return next(err);
  }
}

/** Restreint la route aux rôles indiqués (après authentifier). */
function exigerRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(forbidden('Votre rôle ne permet pas cette action.'));
    }
    return next();
  };
}

module.exports = { authentifier, exigerRole };
