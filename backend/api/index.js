/**
 * Point d'entrée serverless (Vercel) de l'API GeoAssist.
 *
 * Sur Vercel, il n'y a pas de serveur permanent : chaque requête HTTP
 * invoque cette fonction. On réutilise donc exactement la même
 * application Express que src/server.js (creerApp), avec une
 * initialisation paresseuse et unique :
 *
 * - au premier appel (démarrage à froid), on se connecte à MongoDB
 *   (connectDB) puis, si la base est vide, on initialise le jeu de
 *   données de démonstration (initialiser) — comme server.js ;
 * - la promesse d'initialisation est mise en cache dans le module,
 *   donc les invocations « chaudes » suivantes réutilisent la même
 *   connexion Mongoose et la même application Express ;
 * - si l'initialisation échoue, on répond 500 en JSON et on réinitialise
 *   le cache pour que la requête suivante réessaie proprement.
 *
 * Variables d'environnement attendues sur Vercel :
 * MONGODB_URI, JWT_SECRET, CLIENT_URL, NODE_ENV=production.
 * (Sans MONGODB_URI hors production, connectDB démarre la base en
 * mémoire, ce qui permet de simuler ce handler en local.)
 */
const { creerApp } = require('../src/app');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const { initialiser } = require('../src/services/seedService');

let app = null;
let promesseInitialisation = null;

async function initialiserApplication() {
  await connectDB();
  // Base vide (premier déploiement) : jeu de données de démonstration,
  // exactement comme au démarrage de src/server.js.
  const nbComptes = await User.countDocuments();
  if (nbComptes === 0) {
    await initialiser();
    console.log('[serverless] Base initialisée automatiquement (seed).');
  }
  app = creerApp();
  return app;
}

module.exports = async (req, res) => {
  if (!app) {
    if (!promesseInitialisation) {
      promesseInitialisation = initialiserApplication();
    }
    const promesse = promesseInitialisation;
    try {
      await promesse;
    } catch (err) {
      // Échec d'initialisation : on oublie la promesse rejetée pour
      // que la prochaine requête retente la connexion.
      if (promesseInitialisation === promesse) {
        promesseInitialisation = null;
      }
      console.error('[serverless] Échec de l’initialisation :', err);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ erreur: 'Erreur interne du serveur.' }));
      return;
    }
  }
  return app(req, res);
};
