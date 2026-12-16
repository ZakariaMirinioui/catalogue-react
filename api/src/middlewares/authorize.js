const httpError = require('../utils/httpError');

// Fabrique de middleware RBAC : autorise uniquement les rôles fournis.
module.exports = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(httpError(403, 'Accès refusé.'));
  }
  return next();
};
