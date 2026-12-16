// notFound.js — réponse 404 pour toute route inconnue.
// Appelé dans app.js après toutes les routes et avant errorHandler.
module.exports = (req, res) => {
  res.status(404).json({ message: 'Route inconnue.' });
};
