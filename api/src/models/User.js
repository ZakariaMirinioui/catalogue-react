// User.js — schéma Mongoose des comptes (rôle, mot de passe haché, favoris).
// Utilisé par les contrôleurs auth/favoris/commandes. `select: false` sur password :
// le hash n'est jamais renvoyé sauf demande explicite `.select('+password')` à la connexion.
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Le nom est obligatoire.'],
      trim: true,
      maxlength: [80, 'Le nom ne peut pas dépasser 80 caractères.'],
    },
    email: {
      type: String,
      required: [true, "L'email est obligatoire."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email invalide.'],
    },
    password: {
      type: String,
      required: [true, 'Le mot de passe est obligatoire.'],
      select: false,
      minlength: [8, 'Le mot de passe doit contenir au moins 8 caractères.'],
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    favorites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
