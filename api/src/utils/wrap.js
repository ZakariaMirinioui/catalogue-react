// wrap.js — enveloppe un contrôleur async pour transmettre les promesses rejetées à next().
// Appelé dans chaque fichier de routes : wrap(controller.maFonction).
// Sans lui, une erreur async dans un contrôleur ne remonterait pas à errorHandler.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
