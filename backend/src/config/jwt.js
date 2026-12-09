const SECRET_DEV = 'geoassist-dev-secret-change-me';
let averti = false;

/**
 * Secret de signature des JWT.
 * - JWT_SECRET (variable d'environnement) en production — obligatoire.
 * - Repli de développement uniquement, avec avertissement, pour que
 *   l'application démarre sans configuration en local.
 */
function secretJwt() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'JWT_SECRET est requis en production : définissez une longue chaîne aléatoire dans les variables d’environnement.'
    );
  }
  if (!averti) {
    console.warn(
      '[auth] JWT_SECRET non défini : secret de développement utilisé (ne jamais utiliser en production).'
    );
    averti = true;
  }
  return SECRET_DEV;
}

module.exports = { secretJwt };
