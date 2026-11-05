import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getProductById } from '../services/api.js'
import { useCart } from '../context/CartContext.jsx'
import { Loader, ErrorMessage } from '../components/Status.jsx'

function ProductDetails() {
  // useParams() lit le paramètre dynamique :id défini dans la route /produits/:id
  const { id } = useParams()
  const { addToCart } = useCart()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Le useEffect se relance si l'id change dans l'URL
  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError(null)

    async function load() {
      try {
        const data = await getProductById(id)
        if (!ignore) setProduct(data)
      } catch (err) {
        if (!ignore) setError(err.message || 'Produit introuvable')
      } finally {
        if (!ignore) setLoading(false)
      }
    }
    load()

    return () => {
      ignore = true
    }
  }, [id])

  if (loading) return <Loader message="Chargement du produit..." />
  if (error) return <ErrorMessage message={error} />
  if (!product) return null

  return (
    <section className="container details">
      <Link to="/produits">← Retour au catalogue</Link>
      <div className="details-content">
        <img src={product.thumbnail} alt={product.title} />
        <div>
          <h1>{product.title}</h1>
          <p>{product.description}</p>
          <p>
            <strong>Prix :</strong> {product.price} $
          </p>
          <p>
            <strong>Catégorie :</strong> {product.category}
          </p>
          <p>
            <strong>Note :</strong> ⭐ {product.rating} / 5
          </p>
          <button className="btn" onClick={() => addToCart(product)}>
            Ajouter au panier
          </button>
        </div>
      </div>
    </section>
  )
}

export default ProductDetails
