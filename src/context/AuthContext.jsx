import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as api from '../services/api.js'

const AuthContext = createContext(null)

// Authentification réelle : jeton JWT stocké localement, utilisateur rechargé
// via /auth/me au démarrage, favoris synchronisés avec le serveur.
export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(() => Boolean(api.getToken()))

  useEffect(() => {
    let ignore = false

    async function loadSession() {
      if (!api.getToken()) {
        setLoading(false)
        return
      }
      try {
        const { user: current } = await api.getMe()
        if (!ignore) {
          setUser(current)
          setFavorites((current.favorites || []).map(String))
        }
      } catch {
        if (!ignore) {
          setUser(null)
          setFavorites([])
        }
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    loadSession()
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null)
      setFavorites([])
      // Un 401 sur une requête authentifiée déconnecte et redirige vers /login.
      navigate('/login')
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [navigate])

  const login = useCallback(async (email, password) => {
    const { token, user: loggedUser } = await api.login(email, password)
    api.setToken(token)

    let fullUser = loggedUser
    try {
      const { user: current } = await api.getMe()
      fullUser = current
    } catch {
      // On garde les informations renvoyées par /auth/login si /auth/me échoue.
    }

    setUser(fullUser)
    setFavorites((fullUser.favorites || []).map(String))
    return fullUser
  }, [])

  const register = useCallback(
    async ({ name, email, password }) => {
      await api.register({ name, email, password })
      return login(email, password)
    },
    [login]
  )

  const logout = useCallback(() => {
    api.clearToken()
    setUser(null)
    setFavorites([])
  }, [])

  const toggleFavorite = useCallback(
    async (productId) => {
      const id = String(productId)
      if (favorites.includes(id)) {
        await api.removeFavorite(id)
        setFavorites((previous) => previous.filter((item) => item !== id))
        return false
      }
      await api.addFavorite(id)
      setFavorites((previous) => (previous.includes(id) ? previous : [...previous, id]))
      return true
    },
    [favorites]
  )

  const isFavorite = useCallback(
    (productId) => favorites.includes(String(productId)),
    [favorites]
  )

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      loading,
      favorites,
      login,
      register,
      logout,
      toggleFavorite,
      isFavorite,
    }),
    [user, loading, favorites, login, register, logout, toggleFavorite, isFavorite]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un <AuthProvider>')
  }
  return context
}
