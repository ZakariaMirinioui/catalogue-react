const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const wrap = require('../utils/wrap');
const controller = require('../controllers/statsController');

const router = express.Router();

// Toutes les routes de statistiques sont réservées aux administrateurs.
router.use(auth, authorize('admin'));

router.get('/top-customers', wrap(controller.topCustomers));
router.get('/sales-by-category', wrap(controller.salesByCategory));
router.get('/monthly-revenue', wrap(controller.monthlyRevenue));

module.exports = router;
