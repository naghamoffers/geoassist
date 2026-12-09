const mongoose = require('mongoose');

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

const siteSchema = new mongoose.Schema(
  {
    nom: { type: String, required: [true, 'Le nom est obligatoire.'], trim: true, maxlength: 120 },
    adresse: { type: String, required: [true, "L'adresse est obligatoire."], trim: true, maxlength: 250 },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    secteur: { type: mongoose.Schema.Types.ObjectId, ref: 'Secteur', required: true, index: true },
    // Point GeoJSON [longitude, latitude] du site.
    location: { type: pointSchema, required: true },
  },
  { timestamps: true }
);

// Index géospatial (recherche de proximité sur les sites si besoin).
siteSchema.index({ location: '2dsphere' });

siteSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Site', siteSchema);
