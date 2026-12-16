const { validationResult } = require('express-validator');

// Renvoie 400 avec la liste des erreurs de validation express-validator.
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
