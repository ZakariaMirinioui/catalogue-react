// Order.js — schéma Mongoose des commandes et de leurs lignes.
// Chaque ligne copie le titre et le prix au moment de l'achat : la commande
// reste lisible même si le produit change ensuite.
const mongoose = require('mongoose');

// Chaque ligne conserve le titre et le prix unitaire au moment de l'achat.
const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Le produit est obligatoire.'],
    },
    title: {
      type: String,
      required: [true, 'Le titre du produit est obligatoire.'],
      trim: true,
    },
    unitPrice: {
      type: Number,
      required: [true, 'Le prix unitaire est obligatoire.'],
      min: [0, 'Le prix unitaire doit être positif.'],
    },
    quantity: {
      type: Number,
      required: [true, 'La quantité est obligatoire.'],
      min: [1, 'La quantité doit être au moins égale à 1.'],
      validate: {
        validator: Number.isInteger,
        message: 'La quantité doit être un entier.',
      },
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, "L'utilisateur est obligatoire."],
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'Une commande doit contenir au moins une ligne.',
      },
    },
    total: {
      type: Number,
      required: [true, 'Le total est obligatoire.'],
      min: [0, 'Le total doit être positif.'],
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'shipped'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

// Index demandé par l'énoncé : commandes d'un utilisateur triées par date.
orderSchema.index({ user: 1, createdAt: -1 });
// Index utiles aux statistiques et au tri global.
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
