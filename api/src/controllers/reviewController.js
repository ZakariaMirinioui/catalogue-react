// Recalcul rating et ratingCount par agrégation MongoDB.
// On utilise aggregate() au lieu d'une boucle JavaScript : le calcul se fait dans la base,
// ce qui est beaucoup plus rapide et plus sûr pour de gros volumes.
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

async function refreshProductRating(productId) {
  const objectId = new mongoose.Types.ObjectId(productId);

  const [stats] = await Review.aggregate([
    { $match: { product: objectId } },
    {
      $group: {
        _id: '$product',
        rating: { $avg: '$rating' },
        ratingCount: { $sum: 1 },
      },
    },
  ]);

  await Product.findByIdAndUpdate(objectId, {
    // Note : si aucun avis, rating vaut 0 et ratingCount vaut 0.
    rating: stats ? Math.round(stats.rating * 10) / 10 : 0,
    ratingCount: stats ? stats.ratingCount : 0,
  });
}

// GET /api/v1/products/:id/reviews
// Retourne la liste des avis d'un produit, paginée par curseur (_id décroissant).
// nextCursor est nul quand il n'y a plus d'avis à afficher.
exports.list = async (req, res) => {
  const productId = new mongoose.Types.ObjectId(req.params.id);

  // Vérifie que le produit existe avant de chercher ses avis.
  if (!await Product.exists({ _id: productId })) {
    throw httpError(404, 'Produit introuvable.');
  }

  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  let cursor = null;

  if (req.query.cursor !== undefined) {
    if (!/^[a-f\d]{24}$/i.test(String(req.query.cursor))) {
      throw httpError(400, 'Curseur invalide.');
    }
    cursor = new mongoose.Types.ObjectId(String(req.query.cursor));
  }

  const filter = { product: productId };
  if (cursor) {
    filter._id = { $lt: cursor };
  }

  // Lit limit + 1 documents : si il en reste un après limit, on en garde limit et
  // nextCursor pointe vers le suivant ; sinon nextCursor est null (fin de liste).
  const docs = await Review.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .select('rating comment createdAt user')
    .populate('user', 'name')
    .lean();

  const hasMore = docs.length > limit;
  const data = hasMore ? docs.slice(0, limit) : docs;
  const nextCursor = hasMore ? data[limit - 1]._id : null;

  return res.json({ data, nextCursor });
};

// POST /api/v1/products/:id/reviews
// Crée un avis. L'index unique { product: 1, user: 1 } garantit qu'un utilisateur
// ne peut poster qu'un seul avis par produit (erreur 11000 => 409).
exports.create = async (req, res) => {
  const productId = new mongoose.Types.ObjectId(req.params.id);

  if (!await Product.exists({ _id: productId })) {
    throw httpError(404, 'Produit introuvable.');
  }

  let review;
  try {
    review = await Review.create({
      product: productId,
      user: req.user.id,
      rating: req.body.rating,
      comment: req.body.comment || '',
    });
  } catch (error) {
    // Erreur d'index unique : l'utilisateur a déjà noté ce produit.
    if (error.code === 11000) {
      throw httpError(409, 'Vous avez déjà noté ce produit.');
    }
    throw error;
  }

  await refreshProductRating(productId);

  const data = await Review.findById(review._id)
    .select('rating comment createdAt user')
    .populate('user', 'name')
    .lean();

  return res.status(201).json({ data });
};

// DELETE /api/v1/reviews/:id
// Supprime un avis : seul le propriétaire ou un administrateur peut le faire.
exports.remove = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw httpError(404, 'Avis introuvable.');
  }

  const isOwner = String(review.user) === String(req.user.id);
  if (!isOwner && req.user.role !== 'admin') {
    throw httpError(403, "Vous ne pouvez pas supprimer l'avis d'un autre utilisateur.");
  }

  const productId = review.product;
  await review.deleteOne();
  await refreshProductRating(productId);

  return res.status(204).end();
};

exports.refreshProductRating = refreshProductRating;
