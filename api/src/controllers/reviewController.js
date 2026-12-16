const mongoose = require('mongoose');
const Review = require('../models/Review');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

// Recalcule rating et ratingCount par agrégation (jamais par une boucle JavaScript).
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
    rating: stats ? Math.round(stats.rating * 10) / 10 : 0,
    ratingCount: stats ? stats.ratingCount : 0,
  });
}

// GET /api/v1/products/:id/reviews — pagination par curseur, du plus récent au plus ancien.
exports.list = async (req, res) => {
  const productId = new mongoose.Types.ObjectId(req.params.id);
  const exists = await Product.exists({ _id: productId });
  if (!exists) {
    throw httpError(404, 'Produit introuvable.');
  }

  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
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

  // On lit un document de plus pour savoir s'il reste une page.
  const docs = await Review.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .select('rating comment createdAt user')
    .populate('user', 'name')
    .lean();

  const hasMore = docs.length > limit;
  const data = hasMore ? docs.slice(0, limit) : docs;
  const nextCursor = hasMore ? data[data.length - 1]._id : null;

  return res.json({ data, nextCursor });
};

// POST /api/v1/products/:id/reviews
exports.create = async (req, res) => {
  const productId = new mongoose.Types.ObjectId(req.params.id);
  const product = await Product.exists({ _id: productId });
  if (!product) {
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
    // L'index unique composé garantit l'unicité : on traduit l'erreur 11000 en 409.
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

// DELETE /api/v1/reviews/:id — propriétaire ou administrateur.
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
