// Vérifie le jeton JWT Bearer et place { id, role } dans req.user.
// Routes privées l'utilisent avant authorize(...roles).
// Absence ou jeton invalide/expiré → 401 (next avec httpError).
const jwt = require('jsonwebtoken');
const httpError = require('../utils/httpError');

module.exports = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(httpError(401, 'Jeton absent ou invalide.'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch (error) {
    return next(httpError(401, 'Jeton invalide ou expiré.'));
  }
};
