/**
 * Erreur applicative portant un code HTTP.
 * Utilisée par les services et contrôleurs, puis transformée en réponse
 * JSON par le middleware de gestion centralisée des erreurs.
 */
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

const badRequest = (message) => new ApiError(400, message);
const unauthorized = (message = 'Authentification requise.') => new ApiError(401, message);
const forbidden = (message = 'Accès interdit.') => new ApiError(403, message);
const notFound = (message = 'Ressource introuvable.') => new ApiError(404, message);
const conflict = (message) => new ApiError(409, message);

module.exports = { ApiError, badRequest, unauthorized, forbidden, notFound, conflict };
