const User = require('../models/User');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

// GET /api/v1/users/me/favorites
exports.list = async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('favorites')
    .populate('favorites', 'title price thumbnail')
    .lean();

  if (!user) {
    throw httpError(404, 'Utilisateur introuvable.');
  }

  return res.json({ data: user.favorites });
};

// POST /api/v1/users/me/favorites/:productId — $addToSet garantit l'absence de doublon.
exports.add = async (req, res) => {
  const product = await Product.exists({ _id: req.params.productId });
  if (!product) {
    throw httpError(404, 'Produit introuvable.');
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $addToSet: { favorites: req.params.productId } },
    { new: true }
  )
    .select('favorites')
    .lean();

  if (!user) {
    throw httpError(404, 'Utilisateur introuvable.');
  }

  return res.json({ data: user.favorites });
};

// DELETE /api/v1/users/me/favorites/:productId — $pull retire le favori sans erreur s'il est absent.
exports.remove = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $pull: { favorites: req.params.productId } },
    { new: true }
  )
    .select('favorites')
    .lean();

  if (!user) {
    throw httpError(404, 'Utilisateur introuvable.');
  }

  return res.status(204).end();
};
