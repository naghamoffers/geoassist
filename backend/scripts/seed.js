require('dotenv').config();
const { connectDB, closeDB } = require('../src/config/db');
const { initialiser } = require('../src/services/seedService');

async function main() {
  await connectDB();
  const resume = await initialiser();
  console.log('Base initialisée :');
  console.log(`  - ${resume.secteurs} secteurs, ${resume.sites} sites, ${resume.interventions} interventions`);
  console.log('Comptes de démonstration (mot de passe pour tous) :');
  resume.comptes.forEach((c) => console.log(`  - ${c.role} : ${c.email} / ${c.motDePasse}`));
  await closeDB();
  process.exit(0);
}

main().catch((err) => {
  console.error('Échec de l’initialisation :', err);
  process.exit(1);
});
