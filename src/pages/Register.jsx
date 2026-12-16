// Page d'inscription : formulaire nom/email/mot de passe.
// Envoi via useAuth.register, redirection vers /produits à la réussite.

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../components/Toast.jsx'

function Register() {
  const { register } = useAuth()
  const { show } = useToast()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register({ name, email, password })
      show('Compte créé, bienvenue !')
      navigate('/produits', { replace: true })
    } catch (err) {
      setError(err.message || 'Inscription impossible.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="container">
      <div className="auth-card">
        <h1>Inscription</h1>
        <form onSubmit={handleSubmit} className="form">
          <label>
            Nom
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </label>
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
            Mot de passe (8 caractères minimum)
            <input
              type="password"
              value={password}
              minLength={8}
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
            {submitting ? 'Inscription...' : "S'inscrire"}
          </button>
          <small>
            Déjà un compte ? <Link to="/login">Se connecter</Link>
          </small>
        </form>
      </div>
    </section>
  )
}

export default Register
