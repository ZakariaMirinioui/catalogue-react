const express = require('express');
const { body } = require('express-validator');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const validateObjectId = require('../middlewares/validateObjectId');
const wrap = require('../utils/wrap');
const controller = require('../controllers/productController');
const reviewRoutes = require('./reviewRoutes');

const router = express.Router();

// Fabrique de règles : chaque chaîne express-validator est créée neuve pour éviter
// qu'un .optional() appliqué à la mise à jour ne modifie aussi la création.
function buildRules(optional) {
  const rule = (chain) => (optional ? chain.optional() : chain);

  return [
    rule(body('title').isString().withMessage('Le titre doit être une chaîne.').trim().notEmpty().withMessage('Le titre est obligatoire.')),
    rule(body('description').isString().withMessage('La description doit être une chaîne.').trim().notEmpty().withMessage('La description est obligatoire.')),
    rule(body('category').isString().withMessage('La catégorie doit être une chaîne.').trim().notEmpty().withMessage('La catégorie est obligatoire.')),
    rule(body('price').isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif.')),
    rule(body('stock').isInt({ min: 0 }).withMessage('Le stock doit être un entier positif.')),
    // Ces champs sont facultatifs à la création comme à la modification.
    body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('La note doit être comprise entre 0 et 5.'),
    body('ratingCount').optional().isInt({ min: 0 }).withMessage('ratingCount doit être un entier positif.'),
    body('thumbnail').optional().isString().withMessage('La miniature doit être une chaîne.'),
  ];
}

const createRules = buildRules(false);
const updateRules = buildRules(true);

router.get('/', wrap(controller.list));
router.get('/categories', wrap(controller.categories));
router.get('/:id', validateObjectId('id'), wrap(controller.getById));

router.post('/', auth, authorize('admin'), createRules, validate, wrap(controller.create));
router.put('/:id', auth, authorize('admin'), validateObjectId('id'), updateRules, validate, wrap(controller.update));
router.delete('/:id', auth, authorize('admin'), validateObjectId('id'), wrap(controller.remove));

// Routes imbriquées des avis : Router({ mergeParams: true }) dans reviewRoutes.
router.use('/:id/reviews', reviewRoutes);

module.exports = router;
