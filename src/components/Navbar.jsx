import { NavLink, Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function Navbar() {
  const { totalItems } = useCart()
  const { isAuthenticated, user, logout } = useAuth()

  return (
    <header className="navbar">
      <Link to="/" className="logo">
        🛍️ Catalogue
      </Link>
      <nav>
        <NavLink to="/" end>Accueil</NavLink>
        <NavLink to="/produits">Produits</NavLink>
        <NavLink to="/panier">Panier ({totalItems})</NavLink>
        <NavLink to="/admin">Admin</NavLink>
        {isAuthenticated ? (
          <button className="link-btn" onClick={logout}>
            Déconnexion ({user.username})
          </button>
        ) : (
          <NavLink to="/login">Connexion</NavLink>
        )}
      </nav>
    </header>
  )
}

export default Navbar
