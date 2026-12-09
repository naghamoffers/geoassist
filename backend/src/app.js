const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { gestionnaireErreurs, routeIntrouvable } = require('./middlewares/errorHandler');

/**
 * Origines autorisées par CORS.
 * - CLIENT_URL (une ou plusieurs origines séparées par des virgules) :
 *   l'URL du frontend déployé, ex. https://geoassist-frontend.onrender.com
 * - En développement local sans CLIENT_URL : le serveur Vite (port 5173).
 * - En production, CLIENT_URL est obligatoire.
 */
function originesAutorisees() {
  const depuisEnv = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origine) => origine.trim())
    .filter(Boolean);
  if (depuisEnv.length > 0) return depuisEnv;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'CLIENT_URL est requis en production : définissez l’URL du frontend (ex. https://geoassist-frontend.onrender.com).'
    );
  }
  return ['http://localhost:5173', 'http://127.0.0.1:5173'];
}

function creerApp() {
  const app = express();
  app.use(cors({ origin: originesAutorisees() }));
  app.use(express.json());

  // Vérification de santé (utile pour la recette).
  app.get('/api/sante', (req, res) => res.json({ statut: 'ok', service: 'geoassist' }));

  app.use('/api', routes);
  app.use(routeIntrouvable);
  // Gestion centralisée des erreurs (400/401/403/404/409/500 en JSON).
  app.use(gestionnaireErreurs);
  return app;
}

module.exports = { creerApp };
