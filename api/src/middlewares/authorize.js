// Fabrique de middleware RBAC : autorise uniquement les rôles spécifiés.
// Appelé après auth.js, ex. authorize('admin') sur les routes produits et /stats.
// Rôle insuffisant → 403 (l'utilisateur est connu mais non autorisé).
const httpError = require('../utils/httpError');

module.exports = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(httpError(403, 'Accès refusé.'));
  }
  return next();
};
