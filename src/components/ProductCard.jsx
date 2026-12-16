// Carte produit : affichage, cœur favori animé, bouton panier.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from './Toast.jsx'
import { BagIcon, HeartIcon, StarIcon } from './Icons.jsx'

function ProductCard({ product }) {
  const { addToCart } = useCart()
  const { isAuthenticated, isFavorite, toggleFavorite } = useAuth()
  const { show } = useToast()
  const favorite = isFavorite(product.id)
  const [busy, setBusy] = useState(false)
  const [pop, setPop] = useState(false)

  async function handleFavorite() {
    if (!isAuthenticated) return // redirection gérée par AuthContext
    setBusy(true)
    setPop(true)
    try {
      await toggleFavorite(product.id)
      show(favorite ? 'Retiré des favoris' : 'Ajouté aux favoris')
    } catch (err) {
      show(err.message || 'Impossible de mettre à jour le favori.', 'error')
    } finally {
      setBusy(false)
    }
  }

  function handleAddToCart() {
    addToCart(product)
    show(`${product.title} ajouté au panier`)
  }

  return (
    <article className="card">
      <div className="card-media">
        <Link to={`/produits/${product.id}`} aria-label={product.title}>
          <img src={product.thumbnail} alt={product.title} loading="lazy" />
        </Link>
        <button
          type="button"
          className={`favorite-btn${favorite ? ' active' : ''}${pop ? ' pop' : ''}`}
          aria-label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          aria-pressed={favorite}
          onClick={handleFavorite}
          onAnimationEnd={() => setPop(false)}
          disabled={busy}
        >
          <HeartIcon filled={favorite} />
        </button>
      </div>

      <div className="card-body">
        <Link to={`/produits/${product.id}`}>
          <h3>{product.title}</h3>
        </Link>
        <p className="card-meta">
          <span className="category">{product.category}</span>
          <span className="rating" title={`${product.ratingCount || 0} avis`}>
            <StarIcon />
            {Number(product.rating || 0).toFixed(1)}
            <span className="rating-count">({product.ratingCount || 0})</span>
          </span>
        </p>
      </div>

      <div className="card-footer">
        <strong className="price">{product.price} Dh</strong>
        <button className="btn btn-sm" onClick={handleAddToCart}>
          <BagIcon size={15} />
          Ajouter
        </button>
      </div>
    </article>
  )
}

export default ProductCard
