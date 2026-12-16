// Petits composants réutilisables pour les états de chargement et d'erreur
import { AlertIcon } from './Icons.jsx'

export function Loader({ message = 'Chargement...' }) {
  return (
    <div className="status loader" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

export function ErrorMessage({ message }) {
  return (
    <p className="status error" role="alert">
      <AlertIcon />
      {message}
    </p>
  )
}
