const mongoose = require('mongoose');

// Statuts du cycle de vie : À prendre en charge → Affectée → En cours → Terminée.
const STATUTS = ['a_prendre', 'affectee', 'en_cours', 'terminee'];
const LIBELLES_STATUT = {
  a_prendre: 'À prendre en charge',
  affectee: 'Affectée',
  en_cours: 'En cours',
  terminee: 'Terminée',
};

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], required: true, default: 'Point' },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator(v) {
          return (
            Array.isArray(v) &&
            v.length === 2 &&
            v.every((n) => typeof n === 'number' && !Number.isNaN(n)) &&
            v[0] >= -180 &&
            v[0] <= 180 &&
            v[1] >= -90 &&
            v[1] <= 90
          );
        },
        message: 'Les coordonnées doivent être [longitude, latitude] avec des bornes valides.',
      },
    },
  },
  { _id: false }
);

// Une entrée d'historique : chaque transition réussie (création comprise)
// enregistre le statut, l'acteur et la date dans la même écriture que le statut.
const historiqueSchema = new mongoose.Schema(
  {
    statut: { type: String, enum: STATUTS, required: true },
    acteur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, default: Date.now, required: true },
  },
  { _id: false }
);

const noteSchema = new mongoose.Schema(
  {
    texte: {
      type: String,
      required: true,
      trim: true,
      minlength: [1, 'La note ne peut pas être vide.'],
      maxlength: [1000, 'La note ne peut pas dépasser 1000 caractères.'],
    },
    auteur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, default: Date.now, required: true },
  },
  { _id: true }
);

const interventionSchema = new mongoose.Schema(
  {
    titre: { type: String, required: [true, 'Le titre est obligatoire.'], trim: true, maxlength: 200 },
    description: { type: String, required: [true, 'La description est obligatoire.'], trim: true, maxlength: 2000 },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    site: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    secteur: { type: mongoose.Schema.Types.ObjectId, ref: 'Secteur', required: true, index: true },
    technicien: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    // Copie de la position du site : la recherche de proximité ($geoNear)
    // s'exécute directement sur les interventions.
    location: { type: pointSchema, required: true },
    statut: { type: String, enum: STATUTS, default: 'a_prendre', index: true },
    dateCloture: { type: Date, default: null },
    notes: { type: [noteSchema], default: [] },
    historique: { type: [historiqueSchema], default: [] },
  },
  { timestamps: true }
);

// Index géospatial OBLIGATOIRE (cahier des charges) sur le champ
// géographique des interventions — requis par $geoNear.
interventionSchema.index({ location: '2dsphere' });
interventionSchema.index({ statut: 1, createdAt: -1 });

interventionSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Intervention', interventionSchema);
module.exports.STATUTS = STATUTS;
module.exports.LIBELLES_STATUT = LIBELLES_STATUT;
