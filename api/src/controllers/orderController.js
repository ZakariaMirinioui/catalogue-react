// POST /api/v1/orders — création transactionnelle de commande.
// Le stock est vérifié et décrémenté dans la même session que la création de la commande.
// Si un produit est introuvable ou le stock est insuffisant, la transaction est annulée
// (aucune commande n'est créée, stock inchangé).
// Les lignes sont traitées séquentiellement dans la session (pas de Promise.all).
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

exports.create = async (req, res) => {
  const requested = req.body.items;

  // Regroupe les quantités doublons (même productId).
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

      for (const [id, quantity] of quantities) {
        // findOneAndUpdate avec filtre stock : le stock ne devient jamais négatif.
        const product = await Product.findOneAndUpdate(
          { _id: id, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { new: true, session }
        ).lean();

        if (!product) {
          // Produit introuvable ou stock insuffisant → annulation.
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

      // Total recalculé côté serveur à partir des prix en base.
      const total = Math.round(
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

// GET /api/v1/orders — liste de l'utilisateur connecté (ou admin : toutes).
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
