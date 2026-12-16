import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'

function ProductCard({ product }) {
  const { addToCart } = useCart()

  return (
    <article className="card">
      <Link to={`/produits/${product.id}`}>
        <img src={product.thumbnail} alt={product.title} loading="lazy" />
        <h3>{product.title}</h3>
      </Link>
      <p className="category">{product.category}</p>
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
