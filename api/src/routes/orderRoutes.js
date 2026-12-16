const express = require('express');
const { body } = require('express-validator');
const auth = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const validateObjectId = require('../middlewares/validateObjectId');
const wrap = require('../utils/wrap');
const controller = require('../controllers/orderController');

const router = express.Router();

const orderRules = [
  body('items').isArray({ min: 1 }).withMessage('La commande doit contenir au moins un article.'),
  body('items.*.productId').isString().withMessage("L'identifiant produit doit être une chaîne.").isMongoId().withMessage('Identifiant produit invalide.'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('La quantité doit être un entier supérieur ou égal à 1.'),
];

router.use(auth);

router.post('/', orderRules, validate, wrap(controller.create));
router.get('/', wrap(controller.list));
router.get('/:id', validateObjectId('id'), wrap(controller.getById));

module.exports = router;
