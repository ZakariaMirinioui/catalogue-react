// Route protégée : redirige vers /login si l'utilisateur n'est pas connecté.
// adminOnly=true : montre un message "Accès réservé aux administrateurs"
// pour les comptes non-administrés (pas de redirection).

import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Loader } from './Status.jsx'

function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <Loader message="Vérification de la session..." />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (adminOnly && !isAdmin) {
    return (
      <section className="container">
        <h1>Accès refusé</h1>
        <p className="status error" role="alert">
          Cette page est réservée aux administrateurs.
        </p>
      </section>
    )
  }

  return children
}

export default ProtectedRoute
