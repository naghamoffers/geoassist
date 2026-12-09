const mongoose = require('mongoose');

const secteurSchema = new mongoose.Schema(
  {
    // Code unique normalisé (majuscules, sans espaces).
    code: {
      type: String,
      required: [true, 'Le code est obligatoire.'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 10,
    },
    libelle: { type: String, required: [true, 'Le libellé est obligatoire.'], trim: true, maxlength: 100 },
    actif: { type: Boolean, default: true },
  },
  { timestamps: true }
);

secteurSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Secteur', secteurSchema);
