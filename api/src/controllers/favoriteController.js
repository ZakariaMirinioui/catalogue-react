// Gestion des favoris de l'utilisateur connecté.
// Routes : GET /users/me/favorites, POST /users/me/favorites/:productId, DELETE /users/me/favorites/:productId
// Utilise $addToSet (pas de doublon) et $pull (retrait sans erreur si absent).
// Toutes les routes vérifient l'authentification via le middleware auth.

const User = require('../models/User');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

// GET /api/v1/users/me/favorites
// Retourne la liste des produits favoris de l'utilisateur (populés title/price/thumbnail).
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

// POST /api/v1/users/me/favorites/:productId
// Ajoute un produit aux favoris avec $addToSet (garanti pas de doublon).
// Retourne la liste mise à jour.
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

// DELETE /api/v1/users/me/favorites/:productId
// Retire un produit des favoris avec $pull (sans erreur si déjà absent).
// Retourne 204 No Content.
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
