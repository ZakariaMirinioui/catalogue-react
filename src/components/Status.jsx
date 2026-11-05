// Petits composants réutilisables pour les états de chargement et d'erreur
export function Loader({ message = 'Chargement...' }) {
  return (
    <p className="status" role="status">
      ⏳ {message}
    </p>
  )
}

export function ErrorMessage({ message }) {
  return (
    <p className="status error" role="alert">
      ❌ {message}
    </p>
  )
}
