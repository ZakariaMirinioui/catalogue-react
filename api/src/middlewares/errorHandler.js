// Gestion centralisée des erreurs : messages clairs pour le client, aucune trace en production.
module.exports = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // JSON mal formé envoyé par le client.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Corps JSON invalide.' });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Identifiant invalide.' });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Données invalides.',
      errors: Object.values(err.errors).map((error) => error.message),
    });
  }

  // Violation d'index unique.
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

  if (status >= 500) {
    if (process.env.NODE_ENV !== 'test') {
      console.error(err);
    }
    return res.status(status).json({ message: 'Erreur serveur.' });
  }

  return res.status(status).json({ message: err.message });
};
