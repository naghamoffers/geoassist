/**
 * Test d'intégration de l'API : parcours complet
 * connexion → recherche de proximité ($geoNear) → prise en charge →
 * démarrage → clôture, plus statistiques ($group/$avg) et contrôles d'accès.
 */
const request = require('supertest');
const { connectDB, closeDB } = require('../src/config/db');
const { creerApp } = require('../src/app');
const Intervention = require('../src/models/Intervention');
const { initialiser } = require('../src/services/seedService');

let app;

beforeAll(async () => {
  await connectDB();
  await Intervention.syncIndexes();
  await initialiser();
  app = creerApp();
});

afterAll(async () => {
  await closeDB();
});

async function connecter(email) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, motDePasse: 'demo1234' });
  expect(res.status).toBe(200);
  return res.body.token;
}

describe('API GeoAssist', () => {
  test('la connexion échoue avec un mauvais mot de passe (401)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sara.client@geoassist.ma', motDePasse: 'faux' });
    expect(res.status).toBe(401);
  });

  test('une route protégée sans token exige une connexion (401)', async () => {
    const res = await request(app).get('/api/sites');
    expect(res.status).toBe(401);
  });

  test('recherche de proximité : rayon 5 km → 2 demandes, triées par distance', async () => {
    const token = await connecter('yassine.tech@geoassist.ma');
    const res = await request(app)
      .get('/api/interventions/proches?rayon=5')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.resultats).toHaveLength(2);
    expect(res.body.resultats[0].distanceKm).toBeLessThanOrEqual(res.body.resultats[1].distanceKm);
    expect(res.body.resultats[0]).toHaveProperty('nomSite');
    expect(res.body.resultats[0]).toHaveProperty('secteur');
    // Informations limitées avant prise en charge : ni description ni adresse.
    expect(res.body.resultats[0]).not.toHaveProperty('description');
    expect(res.body.resultats[0]).not.toHaveProperty('adresseSite');
  });

  test('recherche de proximité : rayon 50 km → 5 demandes maximum', async () => {
    const token = await connecter('yassine.tech@geoassist.ma');
    const res = await request(app)
      .get('/api/interventions/proches?rayon=50')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.resultats).toHaveLength(5);
  });

  test('statistiques de Sara : total 4, moyenne 60 minutes sur Électricité/Plomberie/Climatisation', async () => {
    const token = await connecter('sara.client@geoassist.ma');
    const res = await request(app)
      .get('/api/statistiques/secteurs')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const parLibelle = Object.fromEntries(res.body.statistiques.map((s) => [s.libelle, s]));
    // Sara : 2 interventions Électricité (ouvertes), 1 Plomberie terminée en 30 min,
    // 1 Climatisation terminée en 90 min.
    expect(parLibelle['Électricité'].total).toBe(2);
    expect(parLibelle['Électricité'].terminees).toBe(0);
    expect(parLibelle['Électricité'].delaiMoyenMinutes).toBeNull();
    expect(parLibelle['Plomberie'].delaiMoyenMinutes).toBe(30);
    expect(parLibelle['Climatisation'].delaiMoyenMinutes).toBe(90);
  });

  test('parcours complet : signalement → prise en charge → démarrage → clôture', async () => {
    const tokenClient = await connecter('sara.client@geoassist.ma');
    const tokenTech = await connecter('yassine.tech@geoassist.ma');

    // Le client retrouve ses sites puis signale une panne.
    const sites = await request(app).get('/api/sites').set('Authorization', `Bearer ${tokenClient}`);
    expect(sites.status).toBe(200);
    expect(sites.body.sites.length).toBeGreaterThan(0);
    const siteId = sites.body.sites[0]._id;

    const creation = await request(app)
      .post('/api/interventions')
      .set('Authorization', `Bearer ${tokenClient}`)
      .send({ titre: 'Panne test API', description: 'Test de bout en bout.', site: siteId });
    expect(creation.status).toBe(201);
    const id = creation.body.intervention._id;
    expect(creation.body.intervention.statut).toBe('a_prendre');

    // Le technicien la prend en charge.
    const prise = await request(app)
      .patch(`/api/interventions/${id}/prise-en-charge`)
      .set('Authorization', `Bearer ${tokenTech}`)
      .send({ rayon: 50 });
    expect(prise.status).toBe(200);
    expect(prise.body.intervention.statut).toBe('affectee');

    // Clôture avant démarrage refusée (409).
    const clotureTropTot = await request(app)
      .patch(`/api/interventions/${id}/statut`)
      .set('Authorization', `Bearer ${tokenTech}`)
      .send({ statut: 'terminee' });
    expect(clotureTropTot.status).toBe(409);

    // Démarrage puis clôture.
    const demarrage = await request(app)
      .patch(`/api/interventions/${id}/statut`)
      .set('Authorization', `Bearer ${tokenTech}`)
      .send({ statut: 'en_cours' });
    expect(demarrage.status).toBe(200);
    const cloture = await request(app)
      .patch(`/api/interventions/${id}/statut`)
      .set('Authorization', `Bearer ${tokenTech}`)
      .send({ statut: 'terminee' });
    expect(cloture.status).toBe(200);
    expect(cloture.body.intervention.statut).toBe('terminee');
    expect(cloture.body.intervention.dateCloture).toBeTruthy();
    expect(cloture.body.intervention.historique).toHaveLength(4);
  });

  test("un client ne peut pas signaler une panne sur le site d'un autre client (403)", async () => {
    const tokenSara = await connecter('sara.client@geoassist.ma');
    const tokenOmar = await connecter('omar.client@geoassist.ma');
    const sitesOmar = await request(app).get('/api/sites').set('Authorization', `Bearer ${tokenOmar}`);
    const siteOmar = sitesOmar.body.sites[0]._id;
    const res = await request(app)
      .post('/api/interventions')
      .set('Authorization', `Bearer ${tokenSara}`)
      .send({ titre: 'Tentative', description: 'Sur le site de Omar.', site: siteOmar });
    expect(res.status).toBe(403);
  });
});
