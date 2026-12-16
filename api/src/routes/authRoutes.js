const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const auth = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const wrap = require('../utils/wrap');
const controller = require('../controllers/authController');

const router = express.Router();

// Limite les tentatives de connexion (désactivée pendant les tests).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Trop de tentatives de connexion, réessayez plus tard.' },
});

router.post(
  '/register',
  [
    body('name').isString().withMessage('Le nom doit être une chaîne.').trim().notEmpty().withMessage('Le nom est obligatoire.'),
    body('email').isString().withMessage("L'email doit être une chaîne.").trim().isEmail().withMessage('Email invalide.'),
    body('password').isString().withMessage('Le mot de passe doit être une chaîne.').isLength({ min: 8 }).withMessage('Le mot de passe doit contenir au moins 8 caractères.'),
  ],
  validate,
  wrap(controller.register)
);

router.post(
  '/login',
  loginLimiter,
  [
    body('email').isString().withMessage("L'email doit être une chaîne.").trim().isEmail().withMessage('Email invalide.'),
    body('password').isString().withMessage('Le mot de passe doit être une chaîne.').notEmpty().withMessage('Le mot de passe est obligatoire.'),
  ],
  validate,
  wrap(controller.login)
);

router.get('/me', auth, wrap(controller.me));

module.exports = router;
