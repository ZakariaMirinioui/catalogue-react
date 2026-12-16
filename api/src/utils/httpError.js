// Crée une erreur HTTP portant un code de statut, exploitée par errorHandler.
function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

module.exports = httpError;
