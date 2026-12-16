// Rejet 400 récursif des clés MongoDB interdites ($, ., [, ])
// Placées après express.json et avant les routes.
// Interdit dans body, query et params : toute clé commençant par $,
// contenant un point ou des crochets. Cela empêche les injections NoSQL.
function hasForbiddenKey(value, depth) {
  if (depth > 12) return false;
  if (value === null || typeof value !== 'object') return false;

  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKey(item, depth + 1));
  }

  return Object.keys(value).some((key) => {
    if (key.startsWith('$') || key.includes('.') || key.includes('[') || key.includes(']')) return true;
    return hasForbiddenKey(value[key], depth + 1);
  });
}

module.exports = (req, res, next) => {
  if (hasForbiddenKey(req.body) || hasForbiddenKey(req.query) || hasForbiddenKey(req.params)) {
    return res.status(400).json({ message: 'Entrée invalide : opérateur MongoDB interdit.' });
  }
  next();
};
