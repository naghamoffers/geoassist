const express = require('express');
const { authentifier, exigerRole } = require('../middlewares/auth');
const authController = require('../controllers/authController');
const secteurController = require('../controllers/secteurController');
const siteController = require('../controllers/siteController');
const interventionController = require('../controllers/interventionController');
const technicienController = require('../controllers/technicienController');
const statistiqueController = require('../controllers/statistiqueController');

const router = express.Router();

// Authentification
router.post('/auth/login', authController.login);
router.get('/auth/me', authentifier, authController.me);

// Secteurs (client)
router.get('/secteurs', authentifier, exigerRole('client'), secteurController.lister);

// Sites (client)
router.get('/sites', authentifier, exigerRole('client'), siteController.lister);
router.post('/sites', authentifier, exigerRole('client'), siteController.creer);
router.patch('/sites/:id', authentifier, exigerRole('client'), siteController.modifier);

// Interventions — /proches doit être déclaré avant /:id
router.get(
  '/interventions/proches',
  authentifier,
  exigerRole('technicien'),
  interventionController.proches
);
router.get('/interventions', authentifier, interventionController.lister);
router.post('/interventions', authentifier, exigerRole('client'), interventionController.creer);
router.get('/interventions/:id', authentifier, interventionController.detail);
router.patch(
  '/interventions/:id/prise-en-charge',
  authentifier,
  exigerRole('technicien'),
  interventionController.prendreEnCharge
);
router.patch(
  '/interventions/:id/statut',
  authentifier,
  exigerRole('technicien'),
  interventionController.changerStatut
);
router.post('/interventions/:id/notes', authentifier, interventionController.ajouterNote);

// Technicien — position et disponibilité
router.patch(
  '/techniciens/me/position',
  authentifier,
  exigerRole('technicien'),
  technicienController.majPosition
);
router.patch(
  '/techniciens/me/disponibilite',
  authentifier,
  exigerRole('technicien'),
  technicienController.majDisponibilite
);

// Statistiques (client)
router.get(
  '/statistiques/secteurs',
  authentifier,
  exigerRole('client'),
  statistiqueController.parSecteur
);

module.exports = router;
