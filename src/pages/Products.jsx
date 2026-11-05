import { useEffect, useState } from 'react'
import { getProducts } from '../services/api.js'
import ProductCard from '../components/ProductCard.jsx'
import { Loader, ErrorMessage } from '../components/Status.jsx'

function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    // Variable "ignore" : évite de mettre à jour l'état si le composant est démonté
    let ignore = false

    async function load() {
      try {
        const data = await getProducts()
        if (!ignore) setProducts(data)
      } catch (err) {
        if (!ignore) setError(err.message || 'Impossible de contacter l’API')
      } finally {
        if (!ignore) setLoading(false)
      }
    }
    load()

    return () => {
      ignore = true
    }
  }, [])

  if (loading) return <Loader message="Chargement des produits..." />
  if (error) return <ErrorMessage message={error} />

  return (
    <section className="container">
      <h1>Catalogue</h1>
      <div className="grid">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}

export default Products
