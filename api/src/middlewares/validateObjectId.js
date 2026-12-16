// Rejette 400 si l'identifiant MongoDB (paramètre :id) n'est pas un ObjectId valide (24 hexadécimaux).
// Empêche les CastError moins lisibles plus loin dans la chaîne.
const httpError = require('../utils/httpError');

module.exports = (param = 'id') => (req, res, next) => {
  const value = req.params[param];
  if (!/^[a-f\d]{24}$/i.test(String(value || ''))) {
    return next(httpError(400, 'Identifiant invalide.'));
  }
  return next();
};
