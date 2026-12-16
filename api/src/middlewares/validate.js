// Lit les erreurs d'express-validator et renvoie 400 + détails.
// Appelé par les routes après leurs règles de validation body(...) .
// Si les données sont valides, next() est appelé sans exécuter le contrôleur.
const { validationResult } = require('express-validator');

module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  return res.status(400).json({
    message: 'Données invalides.',
    errors: result.array().map((error) => ({
      field: error.path,
      message: error.msg,
    })),
  });
};
