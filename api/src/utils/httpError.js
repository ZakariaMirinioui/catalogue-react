// httpError.js — fabrique d'erreurs HTTP (statut + message) pour les contrôleurs.
// Appelé par tous les contrôleurs et middlewares ; lu en dernier par errorHandler.js.
function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

module.exports = httpError;
