const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

// POST /api/v1/orders — création transactionnelle : le stock est décrémenté et la
// commande enregistrée dans la même transaction, ou rien n'est appliqué.
exports.create = async (req, res) => {
  const requested = req.body.items;

  // Regroupe les lignes envoyées deux fois pour le même produit.
  const quantities = new Map();
  for (const item of requested) {
    const id = String(item.productId);
    quantities.set(id, (quantities.get(id) || 0) + item.quantity);
  }

  const session = await mongoose.startSession();
  let order;

  try {
    await session.withTransaction(async () => {
      const lines = [];

      // Les mises à jour sont faites séquentiellement, jamais avec Promise.all,
      // pour rester dans la même session de transaction.
      for (const [id, quantity] of quantities) {
        const product = await Product.findOneAndUpdate(
          { _id: id, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { new: true, session }
        ).lean();

        if (!product) {
          const current = await Product.findById(id).session(session).select('title stock').lean();
          if (!current) {
            throw httpError(404, 'Produit introuvable.');
          }
          throw httpError(400, `Stock insuffisant pour ${current.title}.`);
        }

        lines.push({
          product: product._id,
          title: product.title,
          unitPrice: product.price,
          quantity,
        });
      }

      // Le total est toujours recalculé côté serveur à partir des prix en base.
      const total =
        Math.round(
          lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0) * 100
        ) / 100;

      const [created] = await Order.create(
        [
          {
            user: req.user.id,
            items: lines,
            total,
          },
        ],
        { session }
      );
      order = created;
    });
  } finally {
    await session.endSession();
  }

  return res.status(201).json({ data: order });
};

// GET /api/v1/orders — ses commandes, toutes pour un administrateur.
exports.list = async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { user: req.user.id };
  const data = await Order.find(filter).sort({ createdAt: -1 }).lean();
  return res.json({ data });
};

// GET /api/v1/orders/:id — propriétaire ou administrateur.
exports.getById = async (req, res) => {
  const order = await Order.findById(req.params.id).lean();
  if (!order) {
    throw httpError(404, 'Commande introuvable.');
  }

  const isOwner = String(order.user) === String(req.user.id);
  if (!isOwner && req.user.role !== 'admin') {
    throw httpError(403, 'Accès refusé.');
  }

  return res.json({ data: order });
};
