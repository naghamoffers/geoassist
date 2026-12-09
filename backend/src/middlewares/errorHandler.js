const { ApiError } = require('../utils/errors');

/** Gestion centralisée des erreurs : toute erreur aboutit ici en JSON. */
function gestionnaireErreurs(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ erreur: err.message });
  }
  // Erreurs de validation Mongoose → 400.
  if (err && err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ erreur: messages.join(' ') });
  }
  // Identifiant MongoDB mal formé → 400.
  if (err && err.name === 'CastError') {
    return res.status(400).json({ erreur: 'Identifiant invalide.' });
  }
  // Violation d'unicité (ex. e-mail déjà utilisé) → 400.
  if (err && err.code === 11000) {
    return res.status(400).json({ erreur: 'Cette valeur existe déjà (unicité).' });
  }
  console.error(err);
  return res.status(500).json({ erreur: 'Erreur interne du serveur.' });
}

function routeIntrouvable(req, res) {
  return res.status(404).json({ erreur: 'Route introuvable.' });
}

module.exports = { gestionnaireErreurs, routeIntrouvable };
