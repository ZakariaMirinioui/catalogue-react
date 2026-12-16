// Enveloppe un contrôleur async pour transmettre les promesses rejetées à next().
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
