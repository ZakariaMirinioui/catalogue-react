// Gestion centralisée des erreurs : codes HTTP clairs, pas de trace en production.
// S'exécute après les routes (dernier middleware de app.js).
// Les contrôleurs lèvent des erreurs via httpError ; Mongoose lance ses propres erreurs
// (CastError, ValidationError, 11000 sur index unique).
module.exports = (err, req, res, next) => {
  // Si la réponse a déjà été envoyée (ex. middleware sanitize a envoyé 400),
  // on repasse l'erreur au gestionnaire suivant.
  if (res.headersSent) {
    return next(err);
  }

  // JSON mal formé par le client.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Corps JSON invalide.' });
  }

  // Erreur CastError de Mongoose (identifiant invalide).
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Identifiant invalide.' });
  }

  // Erreur de validation Mongoose (champs requis, min/max, etc.).
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Données invalides.',
      errors: Object.values(err.errors).map((error) => error.message),
    });
  }

  // Conflit d'index unique (err.code 11000).
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    if (fields.includes('email')) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé.' });
    }
    if (fields.includes('product') && fields.includes('user')) {
      return res.status(409).json({ message: 'Vous avez déjà noté ce produit.' });
    }
    return res.status(409).json({ message: 'Conflit : ressource déjà existante.' });
  }

  const status = err.status || 500;

  // 500 en production : message générique, pas de trace client.
  // En test : on affiche la trace dans la console.
  if (status >= 500) {
    if (process.env.NODE_ENV !== 'test') {
      console.error(err);
    }
    return res.status(status).json({ message: 'Erreur serveur.' });
  }

  // Pour les erreurs connues (400, 401, 403, 404, 409) : message transmis.
  return res.status(status).json({ message: err.message });
};
