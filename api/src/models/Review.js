// Review.js — schéma Mongoose des avis (une référence produit + une référence auteur).
// L'unicité « un avis par produit et par utilisateur » est garantie par l'index
// unique composé en bas de fichier, pas par un test dans le code.
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Le produit est obligatoire.'],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, "L'utilisateur est obligatoire."],
    },
    rating: {
      type: Number,
      required: [true, 'La note est obligatoire.'],
      min: [1, 'La note doit être comprise entre 1 et 5.'],
      max: [5, 'La note doit être comprise entre 1 et 5.'],
      validate: {
        validator: Number.isInteger,
        message: 'La note doit être un entier.',
      },
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [500, 'Le commentaire ne peut pas dépasser 500 caractères.'],
      default: '',
    },
  },
  { timestamps: true }
);

// Un utilisateur ne peut publier qu'un seul avis par produit : unicité garantie par l'index.
reviewSchema.index({ product: 1, user: 1 }, { unique: true });
// Index de la pagination par curseur : avis d'un produit, du plus récent au plus ancien.
reviewSchema.index({ product: 1, _id: -1 });

module.exports = mongoose.model('Review', reviewSchema);
