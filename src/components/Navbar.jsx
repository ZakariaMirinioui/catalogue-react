// En-tête de l'application : marque, navigation, panier avec compteur,
// connexion/déconnexion et liens admin/favoris/commandes selon le rôle.

import { NavLink, Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from './Toast.jsx'
import { BagIcon, LogOutIcon, LogoMark } from './Icons.jsx'

function Navbar() {
  const { totalItems } = useCart()
  const { isAuthenticated, isAdmin, user, logout } = useAuth()
  const { show } = useToast()

  function handleLogout() {
    logout()
    show('À bientôt !', 'info')
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        <LogoMark />
        <span>Catalogue</span>
      </Link>
      <nav className="nav-links" aria-label="Navigation">
        <NavLink to="/" end>Accueil</NavLink>
        <NavLink to="/produits">Produits</NavLink>
        <NavLink to="/panier" className="nav-cart">
          <BagIcon size={16} />
          Panier
          <span key={totalItems} className="cart-badge">{totalItems}</span>
        </NavLink>
        {isAuthenticated && <NavLink to="/favoris">Favoris</NavLink>}
        {isAuthenticated && <NavLink to="/commandes">Mes commandes</NavLink>}
        {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        {isAdmin && <NavLink to="/admin/stats">Statistiques</NavLink>}
      </nav>
      <div className="nav-user">
        {isAuthenticated ? (
          <button className="link-btn" onClick={handleLogout}>
            <LogOutIcon />
            Déconnexion ({user.name})
          </button>
        ) : (
          <NavLink to="/login" className="nav-login">Connexion</NavLink>
        )}
      </div>
    </header>
  )
}

export default Navbar
