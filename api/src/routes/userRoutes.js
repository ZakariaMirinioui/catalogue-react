const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const wrap = require('../utils/wrap');
const controller = require('../controllers/userController');

const router = express.Router();

router.get('/', auth, authorize('admin'), wrap(controller.list));

module.exports = router;
