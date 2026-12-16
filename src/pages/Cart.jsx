import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'

function Cart() {
  const { items, removeFromCart, updateQuantity, clearCart, totalItems, totalPrice } =
    useCart()

  if (items.length === 0) {
    return (
      <section className="container">
        <h1>Panier</h1>
        <p>Votre panier est vide.</p>
        <Link to="/produits" className="btn">
          Voir les produits
        </Link>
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
        <button className="btn danger" onClick={clearCart}>
          Vider le panier
        </button>
      </div>
    </section>
  )
}

export default Cart
