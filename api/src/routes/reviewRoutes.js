const express = require('express');
const { body } = require('express-validator');
const auth = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const validateObjectId = require('../middlewares/validateObjectId');
const wrap = require('../utils/wrap');
const controller = require('../controllers/reviewController');

// mergeParams permet de lire :id (produit) depuis le routeur parent /products/:id/reviews.
const router = express.Router({ mergeParams: true });

const reviewRules = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('La note doit être un entier compris entre 1 et 5.'),
  body('comment').optional({ values: 'null' }).isString().withMessage('Le commentaire doit être une chaîne.').trim().isLength({ max: 500 }).withMessage('Le commentaire ne peut pas dépasser 500 caractères.'),
];

// GET /api/v1/products/:id/reviews
router.get('/', validateObjectId('id'), wrap(controller.list));

// POST /api/v1/products/:id/reviews
router.post(
  '/',
  auth,
  validateObjectId('id'),
  reviewRules,
  validate,
  wrap(controller.create)
);

// DELETE /api/v1/reviews/:id
router.delete('/:id', auth, validateObjectId('id'), wrap(controller.remove));

module.exports = router;
