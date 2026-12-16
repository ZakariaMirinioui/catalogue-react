import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getFavorites } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { Loader, ErrorMessage } from '../components/Status.jsx'
import { useToast } from '../components/Toast.jsx'
import { HeartIcon } from '../components/Icons.jsx'

function Favorites() {
  const { toggleFavorite } = useAuth()
  const { show } = useToast()
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const data = await getFavorites()
        if (!ignore) setFavorites(data)
      } catch (err) {
        if (!ignore) setError(err.message || 'Impossible de charger les favoris.')
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [])

  async function handleRemove(productId) {
    setActionError('')
    try {
      await toggleFavorite(productId)
      setFavorites((previous) =>
        previous.filter((product) => String(product.id) !== String(productId))
      )
      show('Retiré des favoris')
    } catch (err) {
      setActionError(err.message || 'Impossible de retirer ce favori.')
    }
  }

  if (loading) return <Loader message="Chargement des favoris..." />
  if (error) return <ErrorMessage message={error} />

  return (
    <section className="container">
      <h1>Mes favoris</h1>
      {actionError && (
        <p className="status error" role="alert">
          {actionError}
        </p>
      )}
      {favorites.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon"><HeartIcon size={28} /></span>
          <p>Aucun favori pour le moment.</p>
          <Link to="/produits" className="btn">Parcourir le catalogue</Link>
        </div>
      ) : (
        <div className="grid">
          {favorites.map((product) => (
            <article key={product.id} className="card">
              <Link to={`/produits/${product.id}`}>
                <img src={product.thumbnail} alt={product.title} loading="lazy" />
                <h3>{product.title}</h3>
              </Link>
              <div className="card-footer">
                <strong>{product.price} Dh</strong>
                <button
                  type="button"
                  className="btn danger btn-sm"
                  aria-label={`Retirer des favoris ${product.title}`}
                  onClick={() => handleRemove(product.id)}
                >
                  <HeartIcon filled />
                  Retirer
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default Favorites
