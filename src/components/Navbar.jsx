// En-tête de l'application : liens de navigation, connexion/déconnexion,
// affichage des liens admin/favoris/commandes selon le rôle de l'utilisateur.

import { NavLink, Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function Navbar() {
  const { totalItems } = useCart()
  const { isAuthenticated, isAdmin, user, logout } = useAuth()

  return (
    <header className="navbar">
      <Link to="/" className="logo">Catalogue</Link>
      <nav>
        <NavLink to="/" end>Accueil</NavLink>
        <NavLink to="/produits">Produits</NavLink>
        <NavLink to="/panier">Panier ({totalItems})</NavLink>
        {isAuthenticated && <NavLink to="/favoris">Favoris</NavLink>}
        {isAuthenticated && <NavLink to="/commandes">Mes commandes</NavLink>}
        {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        {isAdmin && <NavLink to="/admin/stats">Statistiques</NavLink>}
        {isAuthenticated ? (
          <button className="link-btn" onClick={logout}>Déconnexion ({user.name})</button>
        ) : (
          <NavLink to="/login">Connexion</NavLink>
        )}
      </nav>
    </header>
  )
}

export default Navbar
