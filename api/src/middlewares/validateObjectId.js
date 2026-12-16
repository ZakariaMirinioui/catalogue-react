const httpError = require('../utils/httpError');

// Rejette un identifiant MongoDB invalide (24 caractères hexadécimaux) avec un code 400.
module.exports = (param = 'id') => (req, res, next) => {
  const value = req.params[param];
  if (!/^[a-f\d]{24}$/i.test(String(value || ''))) {
    return next(httpError(400, 'Identifiant invalide.'));
  }
  return next();
};
