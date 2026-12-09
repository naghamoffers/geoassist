const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let mongoServer = null;
let dbPath = null;

/**
 * Connexion à MongoDB.
 * - Si MONGODB_URI est défini, on se connecte à cette base (MongoDB local ou distant).
 * - Sinon, on démarre une base MongoDB en mémoire (mongodb-memory-server) :
 *   aucune installation de MongoDB n'est requise, les données sont perdues
 *   à l'arrêt du serveur. Idéal pour le développement et la démonstration.
 *   Les fichiers de données sont placés sous backend/.mongodb/ (et supprimés
 *   à l'arrêt) car /tmp est un tmpfs trop petit sur cette machine.
 */
async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  let uri = process.env.MONGODB_URI;
  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      // En production (ex. Render + MongoDB Atlas), la base en mémoire
      // perdrait toutes les données : on échoue bruyamment plutôt que
      // de démarrer silencieusement sans persistance.
      throw new Error(
        'MONGODB_URI est requis en production : définissez la chaîne de connexion MongoDB Atlas (mongodb+srv://…).'
      );
    }
    // Chargement paresseux : mongodb-memory-server n'est requis qu'en mode sans configuration.
    const { MongoMemoryServer } = require('mongodb-memory-server');
    dbPath = path.join(
      __dirname,
      '..',
      '..',
      '.mongodb',
      `runtime-${process.pid}-${crypto.randomBytes(4).toString('hex')}`
    );
    fs.mkdirSync(dbPath, { recursive: true });
    mongoServer = await MongoMemoryServer.create({ instance: { dbPath } });
    uri = mongoServer.getUri();
    console.log('[db] MongoDB en mémoire démarré (aucune configuration requise).');
  }
  await mongoose.connect(uri);
  console.log('[db] Connecté à MongoDB.');
  return mongoose.connection;
}

async function closeDB() {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
  if (dbPath) {
    try {
      fs.rmSync(dbPath, { recursive: true, force: true });
    } catch (e) {
      // Nettoyage facultatif : les données sont éphémères de toute façon.
    }
    dbPath = null;
  }
}

module.exports = { connectDB, closeDB };
