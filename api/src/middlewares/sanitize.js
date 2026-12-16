// Rejette récursivement toute clé commençant par $ ou contenant un point
// (et les formes entre crochets de type price[$gt]) dans le corps, la query et les paramètres.
function hasForbiddenKey(value, depth = 0) {
  if (depth > 12 || value === null || typeof value !== 'object') {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKey(item, depth + 1));
  }

  return Object.keys(value).some((key) => {
    if (key.startsWith('$') || key.includes('.') || key.includes('[') || key.includes(']')) {
      return true;
    }
    return hasForbiddenKey(value[key], depth + 1);
  });
}

module.exports = (req, res, next) => {
  if (
    hasForbiddenKey(req.body) ||
    hasForbiddenKey(req.query) ||
    hasForbiddenKey(req.params)
  ) {
    return res.status(400).json({
      message: 'Entrée invalide : opérateur MongoDB interdit.',
    });
  }
  return next();
};
