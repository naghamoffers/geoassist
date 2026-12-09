const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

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

const userSchema = new mongoose.Schema(
  {
    nom: { type: String, required: [true, 'Le nom est obligatoire.'], trim: true, maxlength: 100 },
    // E-mail unique normalisé (minuscules, sans espaces).
    email: {
      type: String,
      required: [true, "L'e-mail est obligatoire."],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "L'e-mail est invalide."],
    },
    motDePasse: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['client', 'technicien'], required: true },
    // Les champs disponibilité et position concernent les techniciens.
    disponible: { type: Boolean, default: false },
    location: { type: pointSchema, default: undefined },
    dateMajPosition: { type: Date, default: undefined },
  },
  { timestamps: true }
);

// Hachage du mot de passe avant chaque sauvegarde (création ou modification).
userSchema.pre('save', async function hashMotDePasse(next) {
  if (!this.isModified('motDePasse')) return next();
  this.motDePasse = await bcrypt.hash(this.motDePasse, 10);
  return next();
});

userSchema.methods.comparerMotDePasse = function comparerMotDePasse(motDePasseClair) {
  return bcrypt.compare(motDePasseClair, this.motDePasse);
};

// Ne jamais exposer le mot de passe haché dans les réponses JSON.
userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.motDePasse;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
