// Carte produit : affichage, cœur favori, bouton panier.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function ProductCard({ product }) {
  const { addToCart } = useCart()
  const { isAuthenticated, isFavorite, toggleFavorite } = useAuth()
  const favorite = isFavorite(product.id)
  const [busy, setBusy] = useState(false)

  async function handleFavorite() {
    if (!isAuthenticated) return // redirection gérée par AuthContext
    setBusy(true)
    try {
      await toggleFavorite(product.id)
    } catch {
      // erreur gérée par le composant parent ou un toast
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="card">
      <div className="card-top">
        <Link to={`/produits/${product.id}`}>
          <img src={product.thumbnail} alt={product.title} loading="lazy" />
          <h3>{product.title}</h3>
        </Link>
        <button
          type="button"
          className={`favorite-btn${favorite ? ' active' : ''}`}
          aria-label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          aria-pressed={favorite}
          onClick={handleFavorite}
          disabled={busy}
        >
          {favorite ? '♥' : '♡'}
        </button>
      </div>
      <p className="category">{product.category}</p>
      <p className="rating">
        Note : {Number(product.rating || 0).toFixed(1)} / 5 ({product.ratingCount || 0} avis)
      </p>
      <div className="card-footer">
        <strong>{product.price} Dh</strong>
        <button className="btn" onClick={() => addToCart(product)}>
          Ajouter
        </button>
      </div>
    </article>
  )
}

export default ProductCard
