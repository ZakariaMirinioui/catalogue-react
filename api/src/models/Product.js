// Product.js — schéma Mongoose des produits du catalogue.
// `rating`/`ratingCount` sont la moyenne des avis, recalculée par agrégation
// dans reviewController.js (jamais calculées ici ni en boucle JavaScript).
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Le titre est obligatoire.'],
      trim: true,
      maxlength: [200, 'Le titre ne peut pas dépasser 200 caractères.'],
    },
    description: {
      type: String,
      required: [true, 'La description est obligatoire.'],
      trim: true,
      maxlength: [2000, 'La description ne peut pas dépasser 2000 caractères.'],
    },
    category: {
      type: String,
      required: [true, 'La catégorie est obligatoire.'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Le prix est obligatoire.'],
      min: [0, 'Le prix doit être supérieur ou égal à 0.'],
    },
    stock: {
      type: Number,
      required: [true, 'Le stock est obligatoire.'],
      min: [0, 'Le stock doit être supérieur ou égal à 0.'],
      validate: {
        validator: Number.isInteger,
        message: 'Le stock doit être un entier.',
      },
    },
    rating: {
      type: Number,
      default: 0,
      min: [0, 'La note doit être comprise entre 0 et 5.'],
      max: [5, 'La note doit être comprise entre 0 et 5.'],
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: [0, 'Le nombre de notes doit être positif.'],
    },
    thumbnail: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

// Index composé pour le filtre catégorie + prix et le tri par prix (ex. 24).
productSchema.index({ category: 1, price: 1 });

module.exports = mongoose.model('Product', productSchema);
