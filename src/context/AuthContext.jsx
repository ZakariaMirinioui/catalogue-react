import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

// Authentification SIMULÉE (pas de vrai serveur) :
// n'importe quel nom d'utilisateur est accepté si le mot de passe est "admin".
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  const login = (username, password) => {
    if (username.trim() && password === 'admin') {
      setUser({ username: username.trim() })
      return true
    }
    return false
  }

  const logout = () => setUser(null)

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un <AuthProvider>')
  }
  return context
}
