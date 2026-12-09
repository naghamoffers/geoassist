const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { secretJwt } = require('../config/jwt');
const { badRequest, unauthorized } = require('../utils/errors');

function signerToken(utilisateur) {
  return jwt.sign({ id: utilisateur._id, role: utilisateur.role }, secretJwt(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
}

/** POST /api/auth/login — public. E-mail + mot de passe → session JWT. */
async function login(req, res, next) {
  try {
    const { email, motDePasse } = req.body || {};
    if (!email || !motDePasse) throw badRequest("L'e-mail et le mot de passe sont obligatoires.");
    const utilisateur = await User.findOne({ email: String(email).toLowerCase().trim() }).select(
      '+motDePasse'
    );
    if (!utilisateur) throw unauthorized('Identifiants invalides.');
    const ok = await utilisateur.comparerMotDePasse(motDePasse);
    if (!ok) throw unauthorized('Identifiants invalides.');
    return res.json({ token: signerToken(utilisateur), utilisateur: utilisateur.toJSON() });
  } catch (err) {
    return next(err);
  }
}

/** GET /api/auth/me — identité, rôle et profil du compte courant. */
async function me(req, res) {
  return res.json({ utilisateur: req.user.toJSON() });
}

module.exports = { login, me };
