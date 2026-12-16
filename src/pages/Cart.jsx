// Panier : affichage, modification de quantité, validation de commande.
// Validation appelle POST /orders (transactionnelle) puis redirige vers /commandes.
// Déconnexion si non authentifié, 401 → /login.

import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { createOrder } from '../services/api.js'

function Cart() {
  const { items, removeFromCart, updateQuantity, clearCart, totalItems, totalPrice } =
    useCart()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleOrder() {
    setError('')
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } })
      return
    }

    setSubmitting(true)
    try {
      await createOrder(
        items.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        }))
      )
      clearCart()
      navigate('/commandes', { replace: true, state: { orderCreated: true } })
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { state: { from: location } })
        return
      }
      setError(err.message || 'Impossible de valider la commande.')
    } finally {
      setSubmitting(false)
    }
  }

  if (items.length === 0) {
    return (
      <section className="container">
        <h1>Panier</h1>
        <p>Votre panier est vide.</p>
        <Link to="/produits" className="btn">Voir les produits</Link>
      </section>
    )
  }

  return (
    <section className="container">
      <h1>Panier</h1>
      <ul className="cart-list">
        {items.map((item) => (
          <li key={item.id} className="cart-item">
            <img src={item.thumbnail} alt={item.title} />
            <span className="cart-title">{item.title}</span>
            <span>{item.price} Dh</span>
            <div className="qty">
              <button
                aria-label={`Diminuer la quantité de ${item.title}`}
                onClick={() => updateQuantity(item.id, item.quantity - 1)}
              >
                −
              </button>
              <span data-testid={`qty-${item.id}`}>{item.quantity}</span>
              <button
                aria-label={`Augmenter la quantité de ${item.title}`}
                onClick={() => updateQuantity(item.id, item.quantity + 1)}
              >
                +
              </button>
            </div>
            <button className="btn danger" onClick={() => removeFromCart(item.id)}>
              Supprimer
            </button>
          </li>
        ))}
      </ul>

      <div className="cart-summary">
        <p>
          Nombre d'articles : <strong data-testid="total-items">{totalItems}</strong>
        </p>
        <p>
          Montant total : <strong data-testid="total-price">{totalPrice.toFixed(2)} Dh</strong>
        </p>
        {error && (
          <p className="status error" role="alert">
            {error}
          </p>
        )}
        <div className="cart-actions">
          <button className="btn" onClick={handleOrder} disabled={submitting}>
            {submitting ? 'Validation...' : 'Valider la commande'}
          </button>
          <button className="btn danger" onClick={clearCart}>Vider le panier</button>
        </div>
      </div>
    </section>
  )
}

export default Cart
