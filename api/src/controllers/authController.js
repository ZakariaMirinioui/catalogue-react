const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const httpError = require('../utils/httpError');

const rounds = Number(process.env.BCRYPT_ROUNDS || 10);

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || '1h' }
  );
}

// POST /api/v1/auth/register
exports.register = async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) {
    throw httpError(409, 'Cet email est déjà utilisé.');
  }

  const hash = await bcrypt.hash(String(password), rounds);
  const user = await User.create({
    name: String(name),
    email: String(email),
    password: hash,
  });

  return res.status(201).json({ user: publicUser(user) });
};

// POST /api/v1/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  const valid = user ? await bcrypt.compare(String(password), user.password) : false;

  // Message identique pour un email inconnu et un mauvais mot de passe.
  if (!valid) {
    throw httpError(401, 'Email ou mot de passe incorrect.');
  }

  return res.json({ token: signToken(user), user: publicUser(user) });
};

// GET /api/v1/auth/me
exports.me = async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('name email role favorites')
    .lean();

  if (!user) {
    throw httpError(404, 'Utilisateur introuvable.');
  }

  return res.json({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      favorites: user.favorites,
    },
  });
};
