// Authentification réelle : jeton JWT stocké dans localStorage.
// Au mount, si un token existe, on charge l'utilisateur via /auth/me
// et on synchronise les favoris avec le serveur.
// Écoute globalement l'événement auth:unauthorized (déclenché par l'API
// sur tout 401 authentifié) pour déconnecter et rediriger vers /login.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as api from '../services/api.js'

const AuthContext = createContext(null)

// AuthProvider gère le cycle de vie du jeton et de l'utilisateur.
// - Au chargement : si token présent, api.getMe() pour récupérer le profil.
// - 401 global (via Event 'auth:unauthorized') ⇒ déconnexion + redirection /login.
// - login / register / logout mettent à jour le contexte.
// - toggleFavorite / isFavorite gèrent le cœur sur les cartes et /favoris.

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(() => Boolean(api.getToken()))

  // Chargement de la session au mount : on récupère le profil utilisateur
  // et ses favoris si un token est présent.
  useEffect(() => {
    async function loadSession() {
      if (!api.getToken()) {
        setLoading(false)
        return
      }
      try {
        const { user: current } = await api.getMe()
        setUser(current)
        setFavorites((current.favorites || []).map(String))
      } catch {
        // /auth/me a échoué alors qu'on avait un token ⇒ déconnexion.
        setUser(null)
        setFavorites([])
      } finally {
        setLoading(false)
      }
    }

    loadSession()
    // Nettoyage : évite les mises à jour après un unmount.
    return () => {}
  }, [])

  // Écoute globale : si l'API renvoie 401 sur une requête authentifiée,
  // on vide le contexte et on redirige vers la page de connexion.
  useEffect(() => {
    function handleUnauthorized() {
      setUser(null)
      setFavorites([])
      navigate('/login')
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [navigate])

  // Connexion : appel de l'API, stockage du jeton, rechargement du profil.
  const login = useCallback(async (email, password) => {
    const { token, user: loggedUser } = await api.login(email, password)
    api.setToken(token)

    let fullUser = loggedUser
    try {
      const { user: current } = await api.getMe()
      fullUser = current
    } catch {
      // Si /auth/me échoue, on conserve les info de /auth/login.
    }

    setUser(fullUser)
    setFavorites((fullUser.favorites || []).map(String))
    return fullUser
  }, [])

  // Inscription : enregistre puis connecte automatiquement.
  const register = useCallback(
    async ({ name, email, password }) => {
      await api.register({ name, email, password })
      return login(email, password)
    },
    [login]
  )

  // Déconnexion : efface le token et remet le contexte à vide.
  const logout = useCallback(() => {
    api.clearToken()
    setUser(null)
    setFavorites([])
  }, [])

  // Ajout/retrait d'un favori : appelle l'API et met à jour le état local.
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

  // Vérifie si un produit est déjà en favori.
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

// useAuth doit être appelé à l'intérieur d'un <AuthProvider>.
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un <AuthProvider>')
  }
  return context
}
