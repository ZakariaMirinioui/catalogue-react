// Fiche produit : détails, avis paginés, cœur favori, formulaire d'avis.
// Avis : 5 par page, « Charger plus » via nextCursor.
// Soumission : 409 « Déjà noté », 401 → /login.

import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import { getProductById, getProductReviews, createReview } from '../services/api.js'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { Loader, ErrorMessage } from '../components/Status.jsx'
import { useToast } from '../components/Toast.jsx'
import { BagIcon, ChevronLeftIcon, HeartIcon } from '../components/Icons.jsx'

const REVIEWS_LIMIT = 5

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('fr-FR')
}

function ProductDetails() {
  const { id } = useParams()
  const { addToCart } = useCart()
  const { isAuthenticated, isFavorite, toggleFavorite } = useAuth()
  const { show } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [reviews, setReviews] = useState([])
  const [nextCursor, setNextCursor] = useState(null)
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [reviewsError, setReviewsError] = useState('')

  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')
  const [favoriteError, setFavoriteError] = useState('')
  const [heartPop, setHeartPop] = useState(false)

  // Chargement du produit et des avis au mount (ou changement d'id).
  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError(null)
    setProduct(null)
    setReviews([])
    setNextCursor(null)
    setReviewsLoading(true)
    setReviewsError('')
    setSubmitError('')
    setSubmitSuccess('')
    setFavoriteError('')

    async function loadProduct() {
      try {
        const data = await getProductById(id)
        if (!ignore) setProduct(data)
      } catch (err) {
        if (!ignore) setError(err.message || 'Produit introuvable')
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    async function loadReviews() {
      try {
        const data = await getProductReviews(id, { limit: REVIEWS_LIMIT })
        if (!ignore) {
          setReviews(data.data)
          setNextCursor(data.nextCursor)
        }
      } catch (err) {
        if (!ignore) setReviewsError(err.message || 'Impossible de charger les avis')
      } finally {
        if (!ignore) setReviewsLoading(false)
      }
    }

    loadProduct()
    loadReviews()

    return () => { ignore = true }
  }, [id])

  // Charge la page suivante d'avis (cursor).
  async function handleLoadMore() {
    if (!nextCursor) return
    setReviewsLoading(true)
    setReviewsError('')
    try {
      const data = await getProductReviews(id, {
        limit: REVIEWS_LIMIT,
        cursor: nextCursor,
      })
      setReviews((previous) => [...previous, ...data.data])
      setNextCursor(data.nextCursor)
    } catch (err) {
      setReviewsError(err.message || 'Impossible de charger plus d\'avis')
    } finally {
      setReviewsLoading(false)
    }
  }

  // Basculer un favori (redirection /login si pas connecté).
  async function handleFavorite() {
    if (!isAuthenticated) return // redirection gérée par AuthContext
    setFavoriteError('')
    setHeartPop(true)
    try {
      await toggleFavorite(product.id)
      show(favorite ? 'Retiré des favoris' : 'Ajouté aux favoris')
    } catch (err) {
      setFavoriteError(err.message || 'Impossible de mettre à jour le favori.')
    }
  }

  function handleAddToCart() {
    addToCart(product)
    show(`${product.title} ajouté au panier`)
  }

  // Soumission d'avis : gère 401 (déconnexion) et 409 (déjà noté).
  async function handleReviewSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    setSubmitSuccess('')

    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } })
      return
    }

    setSubmitting(true)
    try {
      await createReview(id, { rating, comment })
      setComment('')
      setRating(5)
      setSubmitSuccess('Votre avis a été publié.')

      // Rafraîchir la fiche et la première page d'avis.
      const [refreshedProduct, refreshedReviews] = await Promise.all([
        getProductById(id),
        getProductReviews(id, { limit: REVIEWS_LIMIT }),
      ])
      setProduct(refreshedProduct)
      setReviews(refreshedReviews.data)
      setNextCursor(refreshedReviews.nextCursor)
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { state: { from: location } })
        return
      }
      if (err.status === 409) {
        setSubmitError('Vous avez déjà noté ce produit')
        return
      }
      setSubmitError(err.message || "Impossible de publier l'avis")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Loader message="Chargement du produit..." />
  if (error) return <ErrorMessage message={error} />
  if (!product) return null

  const favorite = isFavorite(product.id)

  return (
    <section className="container details">
      <Link to="/produits">
        <ChevronLeftIcon />
        Retour au catalogue
      </Link>
      <div className="details-content">
        <img src={product.thumbnail} alt={product.title} />
        <div>
          <h1>{product.title}</h1>
          <p>{product.description}</p>
          <p><strong>Prix :</strong> {product.price} Dh</p>
          <p><strong>Catégorie :</strong> {product.category}</p>
          <p>
            <strong>Note moyenne :</strong> {Number(product.rating || 0).toFixed(1)} / 5 (
            {product.ratingCount || 0} avis)
          </p>
          <p><strong>Stock :</strong> {product.stock}</p>
          <div className="details-actions">
            <button className="btn" onClick={handleAddToCart}>
              <BagIcon size={16} />
              Ajouter au panier
            </button>
            <button
              type="button"
              className={`btn secondary favorite-toggle${favorite ? ' active' : ''}`}
              aria-label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              aria-pressed={favorite}
              onClick={handleFavorite}
            >
              <span
                className={`heart${heartPop ? ' pop' : ''}`}
                onAnimationEnd={() => setHeartPop(false)}
              >
                <HeartIcon filled={favorite} />
              </span>
              {favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            </button>
          </div>
          {favoriteError && (
            <p className="status error" role="alert">
              {favoriteError}
            </p>
          )}
        </div>
      </div>

      <section className="reviews">
        <h2>Avis ({product.ratingCount || 0})</h2>
        {reviewsLoading ? (
          <Loader message="Chargement des avis..." />
        ) : reviewsError ? (
          <ErrorMessage message={reviewsError} />
        ) : reviews.length === 0 ? (
          <p>Aucun avis pour le moment.</p>
        ) : (
          <ul className="review-list">
            {reviews.map((review) => (
              <li key={review.id} className="review-item">
                <div className="review-meta">
                  <strong>{review.user?.name || 'Utilisateur'}</strong>
                  <span>{review.rating} / 5</span>
                  <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
                </div>
                {review.comment && <p>{review.comment}</p>}
              </li>
            ))}
          </ul>
        )}
        {nextCursor && (
          <button
            type="button"
            className="btn"
            onClick={handleLoadMore}
            disabled={reviewsLoading}
          >
            {reviewsLoading ? 'Chargement...' : 'Charger plus'}
          </button>
        )}
      </section>

      <section className="review-form">
        <h2>Laisser un avis</h2>
        {isAuthenticated ? (
          <form className="form" onSubmit={handleReviewSubmit}>
            <label>
              Note
              <select
                value={rating}
                onChange={(event) => setRating(Number(event.target.value))}
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value} / 5
                  </option>
                ))}
              </select>
            </label>
            <label>
              Commentaire
              <textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={500}
                rows={3}
                placeholder="Votre avis sur ce produit"
              />
            </label>
            {submitError && (
              <p className="status error" role="alert">
                {submitError}
              </p>
            )}
            {submitSuccess && (
              <p className="status" role="status">
                {submitSuccess}
              </p>
            )}
            <button className="btn" type="submit" disabled={submitting}>
              {submitting ? 'Publication...' : "Publier l'avis"}
            </button>
          </form>
        ) : (
          <p>
            Connectez-vous pour publier un avis.{' '}
            <Link to="/login" state={{ from: location }}>
              Se connecter
            </Link>
          </p>
        )}
      </section>
    </section>
  )
}

export default ProductDetails
