require('dotenv').config();
const { creerApp } = require('./app');
const { connectDB, closeDB } = require('./config/db');
const User = require('./models/User');
const { initialiser } = require('./services/seedService');

const PORT = process.env.PORT || 5000;

async function demarrer() {
  await connectDB();
  // Avec la base en mémoire (démarrage sans configuration), la base est vide :
  // on initialise automatiquement le jeu de données de démonstration.
  const nbComptes = await User.countDocuments();
  if (nbComptes === 0) {
    const resume = await initialiser();
    console.log('[seed] Base initialisée automatiquement :');
    resume.comptes.forEach((c) => console.log(`  - ${c.role} : ${c.email} / ${c.motDePasse}`));
  }
  const app = creerApp();
  app.listen(PORT, () => {
    console.log(`[serveur] GeoAssist API en écoute sur http://localhost:${PORT}`);
  });
}

demarrer().catch((err) => {
  console.error('Échec du démarrage :', err);
  process.exit(1);
});

// Arrêt propre (Ctrl+C) : ferme MongoDB et nettoie les fichiers temporaires.
async function arretPropre(signal) {
  console.log(`\n[serveur] Arrêt (${signal})…`);
  await closeDB();
  process.exit(0);
}
process.on('SIGINT', () => arretPropre('SIGINT'));
process.on('SIGTERM', () => arretPropre('SIGTERM'));
