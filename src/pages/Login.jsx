// Page de connexion : formulaire email/mot de passe.
// Envoi via useAuth.login, redirection vers la page d'origine ou /produits.

import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../components/Toast.jsx'

function Login() {
  const { login } = useAuth()
  const { show } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Page vers laquelle revenir après la connexion (définie par ProtectedRoute)
  const from = location.state?.from?.pathname || '/produits'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const user = await login(email, password)
      show(`Bienvenue, ${user?.name || 'connecté'} !`)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message || 'Connexion impossible.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="container">
      <div className="auth-card">
        <h1>Connexion</h1>
        <form onSubmit={handleSubmit} className="form">
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Mot de passe
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error && (
            <p className="status error" role="alert">
              {error}
            </p>
          )}
          <button className="btn" type="submit" disabled={submitting}>
            {submitting ? 'Connexion...' : 'Se connecter'}
          </button>
          <small>
            Pas encore de compte ? <Link to="/register">Créer un compte</Link>
          </small>
        </form>
      </div>
    </section>
  )
}

export default Login
