/**
 * Tests unitaires minimum (cahier des charges) :
 * 1. Une prise en charge valide prépare la mise à jour du statut,
 *    du technicien et de l'entrée d'historique.
 * 2. Un technicien indisponible ou déjà occupé ne peut pas prendre
 *    une nouvelle intervention (test paramétré).
 * 3. Le technicien affecté ne peut pas clôturer une intervention
 *    encore au statut affecté.
 */
const mongoose = require('mongoose');
const { connectDB, closeDB } = require('../src/config/db');
const User = require('../src/models/User');
const Intervention = require('../src/models/Intervention');
const service = require('../src/services/interventionService');

const POSITION = { type: 'Point', coordinates: [-8.53, 32.25] };

beforeAll(async () => {
  await connectDB();
  await Intervention.syncIndexes();
});

afterAll(async () => {
  await closeDB();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Intervention.deleteMany({});
});

async function creerTechnicien(surcharge = {}) {
  return User.create({
    nom: 'Tech Test',
    email: `tech-${Date.now()}-${Math.random()}@test.ma`,
    motDePasse: 'secret123',
    role: 'technicien',
    disponible: true,
    location: POSITION,
    ...surcharge,
  });
}

function creerIntervention(surcharge = {}) {
  const base = {
    titre: 'Panne test',
    description: 'Description test',
    client: new mongoose.Types.ObjectId(),
    site: new mongoose.Types.ObjectId(),
    secteur: new mongoose.Types.ObjectId(),
    location: POSITION,
    statut: 'a_prendre',
    historique: [],
  };
  return Intervention.create({ ...base, ...surcharge });
}

describe('prise en charge', () => {
  test('1. une prise en charge valide prépare statut + technicien + historique', () => {
    const technicien = { _id: new mongoose.Types.ObjectId() };
    const miseAJour = service.construirePriseEnCharge(technicien);
    expect(miseAJour.$set.statut).toBe('affectee');
    expect(miseAJour.$set.technicien).toEqual(technicien._id);
    expect(miseAJour.$push.historique.statut).toBe('affectee');
    expect(miseAJour.$push.historique.acteur).toEqual(technicien._id);
    expect(miseAJour.$push.historique.date).toBeInstanceOf(Date);
  });

  test.each([
    ['indisponible', { disponible: false, missionActive: false }],
    ['déjà occupé', { disponible: true, missionActive: true }],
  ])(
    '2. un technicien %s ne peut pas prendre une nouvelle intervention',
    async (_libelle, cas) => {
      const technicien = await creerTechnicien({ disponible: cas.disponible });
      if (cas.missionActive) {
        await creerIntervention({ statut: 'affectee', technicien: technicien._id });
      }
      await expect(service.verifierEligibilite(technicien)).rejects.toMatchObject({ status: 409 });
    }
  );

  test("3. le technicien affecté ne peut pas clôturer une intervention encore affectée", async () => {
    const technicien = await creerTechnicien();
    const intervention = await creerIntervention({ statut: 'affectee', technicien: technicien._id });
    await expect(service.changerStatut(intervention, technicien, 'terminee')).rejects.toMatchObject({
      status: 409,
    });
  });

  test("3b. la transition affectée → en cours est autorisée", async () => {
    const technicien = await creerTechnicien();
    const intervention = await creerIntervention({ statut: 'affectee', technicien: technicien._id });
    const resultat = await service.changerStatut(intervention, technicien, 'en_cours');
    expect(resultat.statut).toBe('en_cours');
    expect(resultat.historique).toHaveLength(1);
    expect(resultat.historique[0].statut).toBe('en_cours');
  });
});
