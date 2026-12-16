const express = require('express');
const auth = require('../middlewares/auth');
const validateObjectId = require('../middlewares/validateObjectId');
const wrap = require('../utils/wrap');
const controller = require('../controllers/favoriteController');

const router = express.Router();

// Ces routes sont montées avant les routes d'administration des utilisateurs
// pour que /me/favorites ne soit jamais interprété comme un :id.
router.get('/me/favorites', auth, wrap(controller.list));
router.post('/me/favorites/:productId', auth, validateObjectId('productId'), wrap(controller.add));
router.delete('/me/favorites/:productId', auth, validateObjectId('productId'), wrap(controller.remove));

module.exports = router;
