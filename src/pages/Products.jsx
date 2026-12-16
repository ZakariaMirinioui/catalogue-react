// Catalogue produit : affichage filtrable, pagination et tri.
// Filtres : recherche (q), catégorie, prix min/max, en stock, tri.
// Application des filtres remet la page à 1. Les filtres sont conservés
// lors du changement de page.

import { useEffect, useState } from 'react'
import { getCategories, getProducts } from '../services/api.js'
import ProductCard from '../components/ProductCard.jsx'
import { Loader, ErrorMessage } from '../components/Status.jsx'

const INITIAL_FILTERS = {
  q: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  inStock: false,
  sort: '-createdAt',
}

function Products() {
  const [products, setProducts] = useState([])
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 })
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(INITIAL_FILTERS)
  const [applied, setApplied] = useState(INITIAL_FILTERS)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Chargement des catégories depuis l'API (facultatif).
  useEffect(() => {
    getCategories().then((data) => setCategories(data)).catch(() => {})
  }, [])

  // Chargement des produits : les paramètres sont ceux d'applied (filtres actifs)
  // avec une limite par défaut de 12 et la page courante.
  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError(null)

    async function load() {
      try {
        const data = await getProducts({
          page,
          limit: 12,
          q: applied.q,
          category: applied.category,
          minPrice: applied.minPrice,
          maxPrice: applied.maxPrice,
          inStock: applied.inStock ? 'true' : '',
          sort: applied.sort,
        })
        if (!ignore) {
          setProducts(data.data)
          setMeta({ page: data.page, pages: data.pages, total: data.total })
        }
      } catch (err) {
        if (!ignore) setError(err.message || "Impossible de contacter l'API")
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    load()
    return () => { ignore = true }
  }, [applied, page])

  function handleChange(event) {
    const { name, value, type, checked } = event.target
    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  function handleFilterSubmit(event) {
    event.preventDefault()
    setPage(1)
    setApplied({ ...form })
  }

  return (
    <section className="container">
      <h1>Catalogue</h1>

      <form className="filters" onSubmit={handleFilterSubmit}>
        <label>
          Recherche
          <input
            type="search"
            name="q"
            value={form.q}
            onChange={handleChange}
            placeholder="Rechercher un produit"
          />
        </label>
        <label>
          Catégorie
          <select name="category" value={form.category} onChange={handleChange}>
            <option value="">Toutes</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label>
          Prix minimum
          <input
            type="number"
            name="minPrice"
            min="0"
            step="0.01"
            value={form.minPrice}
            onChange={handleChange}
          />
        </label>
        <label>
          Prix maximum
          <input
            type="number"
            name="maxPrice"
            min="0"
            step="0.01"
            value={form.maxPrice}
            onChange={handleChange}
          />
        </label>
        <label>
          Tri
          <select name="sort" value={form.sort} onChange={handleChange}>
            <option value="-createdAt">Plus récents</option>
            <option value="price">Prix croissant</option>
            <option value="-price">Prix décroissant</option>
            <option value="rating">Meilleure note</option>
            <option value="title">Titre (A-Z)</option>
          </select>
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            name="inStock"
            checked={form.inStock}
            onChange={handleChange}
          />
          En stock
        </label>
        <button className="btn" type="submit">Appliquer</button>
      </form>

      {loading ? (
        <Loader message="Chargement des produits..." />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : (
        <>
          <p className="result-count">
            {meta.total} produit{meta.total > 1 ? 's' : ''} trouvé{meta.total > 1 ? 's' : ''}
          </p>
          {products.length === 0 ? (
            <p className="status">Aucun produit trouvé pour ces critères.</p>
          ) : (
            <div className="grid">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
          <nav className="pagination" aria-label="Pagination des produits">
            <button
              type="button"
              className="btn"
              disabled={meta.page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Précédent
            </button>
            <span>
              Page {meta.page} / {Math.max(1, meta.pages)}
            </span>
            <button
              type="button"
              className="btn"
              disabled={meta.page >= meta.pages}
              onClick={() => setPage((current) => current + 1)}
            >
              Suivant
            </button>
          </nav>
        </>
      )}
    </section>
  )
}

export default Products
