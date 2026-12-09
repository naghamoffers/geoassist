const User = require('../models/User');
const Secteur = require('../models/Secteur');
const Site = require('../models/Site');
const Intervention = require('../models/Intervention');

const MOT_DE_PASSE_DEMO = 'demo1234';

// Coordonnées autour de Youssoufia [longitude, latitude].
// Les distances depuis la position du technicien Yassine (-8.53, 32.25) :
// site A ≈ 0 km, B ≈ 1,1 km, C ≈ 3,6 km, D ≈ 9,3 km, E ≈ 16,5 km, F ≈ 27,3 km.
// Elles permettent de vérifier les rayons, le tri par distance, l'exclusion
// des interventions trop éloignées et l'isolation des données des clients.
const POSITIONS = {
  techYassine: [-8.53, 32.25],
  techKarim: [-8.52, 32.26],
  siteA: [-8.53, 32.25],
  siteB: [-8.52, 32.255],
  siteC: [-8.5, 32.27],
  siteD: [-8.45, 32.3],
  siteE: [-8.4, 32.35],
  siteF: [-8.3, 32.4],
};

const minutesAvant = (minutes) => new Date(Date.now() - minutes * 60 * 1000);
const joursAvant = (jours) => new Date(Date.now() - jours * 24 * 60 * 60 * 1000);

/**
 * Jeu de données d'initialisation (cahier des charges) :
 * 2 clients, 2 techniciens, 3 secteurs actifs (+ 1 inactif de démonstration),
 * 6 sites géolocalisés, 10 interventions avec différents statuts.
 */
async function initialiser() {
  await Intervention.deleteMany({});
  await Site.deleteMany({});
  await Secteur.deleteMany({});
  await User.deleteMany({});

  const secteurs = await Secteur.insertMany([
    { code: 'ELE', libelle: 'Électricité', actif: true },
    { code: 'PLO', libelle: 'Plomberie', actif: true },
    { code: 'CLI', libelle: 'Climatisation', actif: true },
    { code: 'ASC', libelle: 'Ascenseurs', actif: false }, // inactif : non sélectionnable
  ]);
  const secteurParCode = Object.fromEntries(secteurs.map((s) => [s.code, s]));

  const [sara, omar, yassine, karim] = await User.create([
    { nom: 'Sara Benali', email: 'sara.client@geoassist.ma', motDePasse: MOT_DE_PASSE_DEMO, role: 'client' },
    { nom: 'Omar Idrissi', email: 'omar.client@geoassist.ma', motDePasse: MOT_DE_PASSE_DEMO, role: 'client' },
    {
      nom: 'Yassine El Fassi',
      email: 'yassine.tech@geoassist.ma',
      motDePasse: MOT_DE_PASSE_DEMO,
      role: 'technicien',
      disponible: true, // libre : peut chercher et prendre une demande
      location: { type: 'Point', coordinates: POSITIONS.techYassine },
      dateMajPosition: minutesAvant(15),
    },
    {
      nom: 'Karim Haddad',
      email: 'karim.tech@geoassist.ma',
      motDePasse: MOT_DE_PASSE_DEMO,
      role: 'technicien',
      disponible: false, // occupé : mission affectée en cours
      location: { type: 'Point', coordinates: POSITIONS.techKarim },
      dateMajPosition: minutesAvant(60),
    },
  ]);

  const [siteA, siteB, siteC, siteD, siteE, siteF] = await Site.create([
    { nom: 'Supérette Al Amal', adresse: '12, avenue Hassan II, Youssoufia', client: sara._id, secteur: secteurParCode.ELE._id, location: { type: 'Point', coordinates: POSITIONS.siteA } },
    { nom: 'Café Central', adresse: '5, rue des Orangers, Youssoufia', client: sara._id, secteur: secteurParCode.PLO._id, location: { type: 'Point', coordinates: POSITIONS.siteB } },
    { nom: 'Bureau Comptable Nour', adresse: '8, boulevard Mohammed V, Youssoufia', client: sara._id, secteur: secteurParCode.CLI._id, location: { type: 'Point', coordinates: POSITIONS.siteC } },
    { nom: 'Pharmacie Al Manar', adresse: '23, avenue Al Massira, Youssoufia', client: omar._id, secteur: secteurParCode.ELE._id, location: { type: 'Point', coordinates: POSITIONS.siteD } },
    { nom: 'Hôtel Les Oliviers', adresse: 'Route de Safi, Youssoufia', client: omar._id, secteur: secteurParCode.PLO._id, location: { type: 'Point', coordinates: POSITIONS.siteE } },
    { nom: 'Usine Textile Safa', adresse: 'Zone industrielle, Youssoufia', client: omar._id, secteur: secteurParCode.CLI._id, location: { type: 'Point', coordinates: POSITIONS.siteF } },
  ]);

  const creation = (client, date) => ({ statut: 'a_prendre', acteur: client._id, date });
  const prise = (tech, date) => ({ statut: 'affectee', acteur: tech._id, date });
  const demarrage = (tech, date) => ({ statut: 'en_cours', acteur: tech._id, date });
  const cloture = (tech, date) => ({ statut: 'terminee', acteur: tech._id, date });

  const interventions = await Intervention.create([
    {
      titre: 'Panne de courant — caisse',
      description: 'Coupure totale au niveau de la caisse, les congélateurs sont à l’arrêt.',
      client: sara._id, site: siteA._id, secteur: secteurParCode.ELE._id,
      location: siteA.location, statut: 'a_prendre',
      historique: [creation(sara, joursAvant(2))],
      createdAt: joursAvant(2),
    },
    {
      titre: 'Fuite d’eau — cuisine',
      description: 'Fuite sous l’évier de la cuisine, eau au sol.',
      client: sara._id, site: siteB._id, secteur: secteurParCode.PLO._id,
      location: siteB.location, statut: 'terminee',
      technicien: yassine._id,
      dateCloture: new Date(joursAvant(3).getTime() + 30 * 60 * 1000), // clôturée après 30 min
      historique: [
        creation(sara, joursAvant(3)),
        prise(yassine, new Date(joursAvant(3).getTime() + 10 * 60 * 1000)),
        demarrage(yassine, new Date(joursAvant(3).getTime() + 15 * 60 * 1000)),
        cloture(yassine, new Date(joursAvant(3).getTime() + 30 * 60 * 1000)),
      ],
      createdAt: joursAvant(3),
    },
    {
      titre: 'Climatisation en panne',
      description: 'La climatisation du bureau ne démarre plus.',
      client: sara._id, site: siteC._id, secteur: secteurParCode.CLI._id,
      location: siteC.location, statut: 'terminee',
      technicien: karim._id,
      dateCloture: new Date(joursAvant(4).getTime() + 90 * 60 * 1000), // clôturée après 90 min
      historique: [
        creation(sara, joursAvant(4)),
        prise(karim, new Date(joursAvant(4).getTime() + 20 * 60 * 1000)),
        demarrage(karim, new Date(joursAvant(4).getTime() + 40 * 60 * 1000)),
        cloture(karim, new Date(joursAvant(4).getTime() + 90 * 60 * 1000)),
      ],
      createdAt: joursAvant(4),
    },
    {
      titre: 'Éclairage du couloir défectueux',
      description: 'Deux néons du couloir principal ne s’allument plus.',
      client: sara._id, site: siteA._id, secteur: secteurParCode.ELE._id,
      location: siteA.location, statut: 'a_prendre',
      historique: [creation(sara, joursAvant(1))],
      createdAt: joursAvant(1),
    },
    {
      titre: 'Prise électrique défectueuse',
      description: 'Étincelles au branchement du réfrigérateur de la pharmacie.',
      client: omar._id, site: siteD._id, secteur: secteurParCode.ELE._id,
      location: siteD.location, statut: 'a_prendre',
      historique: [creation(omar, joursAvant(2))],
      createdAt: joursAvant(2),
    },
    {
      titre: 'Chauffe-eau en panne',
      description: 'Plus d’eau chaude dans les chambres du premier étage.',
      client: omar._id, site: siteE._id, secteur: secteurParCode.PLO._id,
      location: siteE.location, statut: 'a_prendre',
      historique: [creation(omar, joursAvant(1))],
      createdAt: joursAvant(1),
    },
    {
      titre: 'Ventilation de l’atelier arrêtée',
      description: 'L’extracteur d’air de l’atelier ne tourne plus.',
      client: omar._id, site: siteF._id, secteur: secteurParCode.CLI._id,
      location: siteF.location, statut: 'a_prendre',
      historique: [creation(omar, joursAvant(1))],
      createdAt: joursAvant(1),
    },
    {
      titre: 'Disjoncteur du tableau électrique',
      description: 'Le disjoncteur principal saute dès qu’on le réarme.',
      client: omar._id, site: siteD._id, secteur: secteurParCode.ELE._id,
      location: siteD.location, statut: 'affectee',
      technicien: karim._id,
      historique: [
        creation(omar, joursAvant(1)),
        prise(karim, minutesAvant(120)),
      ],
      notes: [{ texte: 'Merci de passer avant 17h, la pharmacie ferme tôt.', auteur: omar._id, date: minutesAvant(90) }],
      createdAt: joursAvant(1),
    },
    {
      titre: 'Robinet cassé — salle de bain',
      description: 'Robinet de la salle de bain 204 cassé, fuite continue.',
      client: omar._id, site: siteE._id, secteur: secteurParCode.PLO._id,
      location: siteE.location, statut: 'terminee',
      technicien: yassine._id,
      dateCloture: new Date(joursAvant(2).getTime() + 45 * 60 * 1000), // clôturée après 45 min
      historique: [
        creation(omar, joursAvant(2)),
        prise(yassine, new Date(joursAvant(2).getTime() + 5 * 60 * 1000)),
        demarrage(yassine, new Date(joursAvant(2).getTime() + 10 * 60 * 1000)),
        cloture(yassine, new Date(joursAvant(2).getTime() + 45 * 60 * 1000)),
      ],
      notes: [{ texte: 'Robinet remplacé, fuite colmatée. Test effectué.', auteur: yassine._id, date: new Date(joursAvant(2).getTime() + 40 * 60 * 1000) }],
      createdAt: joursAvant(2),
    },
    {
      titre: 'Compresseur de climatisation HS',
      description: 'Le compresseur de la climatisation centrale est hors service.',
      client: omar._id, site: siteF._id, secteur: secteurParCode.CLI._id,
      location: siteF.location, statut: 'terminee',
      technicien: karim._id,
      dateCloture: new Date(joursAvant(5).getTime() + 120 * 60 * 1000), // clôturée après 120 min
      historique: [
        creation(omar, joursAvant(5)),
        prise(karim, new Date(joursAvant(5).getTime() + 30 * 60 * 1000)),
        demarrage(karim, new Date(joursAvant(5).getTime() + 60 * 60 * 1000)),
        cloture(karim, new Date(joursAvant(5).getTime() + 120 * 60 * 1000)),
      ],
      createdAt: joursAvant(5),
    },
  ]);

  return {
    comptes: [
      { role: 'client', email: 'sara.client@geoassist.ma', motDePasse: MOT_DE_PASSE_DEMO },
      { role: 'client', email: 'omar.client@geoassist.ma', motDePasse: MOT_DE_PASSE_DEMO },
      { role: 'technicien', email: 'yassine.tech@geoassist.ma', motDePasse: MOT_DE_PASSE_DEMO },
      { role: 'technicien', email: 'karim.tech@geoassist.ma', motDePasse: MOT_DE_PASSE_DEMO },
    ],
    secteurs: secteurs.length,
    sites: 6,
    interventions: interventions.length,
  };
}

module.exports = { initialiser, MOT_DE_PASSE_DEMO };
