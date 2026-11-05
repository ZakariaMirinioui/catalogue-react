import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  // Page vers laquelle revenir après la connexion (définie par ProtectedRoute)
  const from = location.state?.from?.pathname || '/admin'

  const handleSubmit = (e) => {
    e.preventDefault()
    if (login(username, password)) {
      navigate(from, { replace: true })
    } else {
      setError('Identifiants incorrects (mot de passe : admin)')
    }
  }

  return (
    <section className="container">
      <h1>Connexion</h1>
      <form onSubmit={handleSubmit} className="form">
        <label>
          Nom d'utilisateur
          <input value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label>
          Mot de passe
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="status error">{error}</p>}
        <button className="btn" type="submit">
          Se connecter
        </button>
        <small>Authentification simulée : n'importe quel nom + mot de passe « admin ».</small>
      </form>
    </section>
  )
}

export default Login
