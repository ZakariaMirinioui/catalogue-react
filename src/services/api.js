// Service centralisé d'accès à l'API du catalogue (préfixe /api/v1).
// Le jeton JWT est ajouté automatiquement dans l'en-tête Authorization.
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1').replace(
  /\/$/,
  ''
)

const TOKEN_KEY = 'catalogue_token'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // stockage indisponible (navigation privée par exemple)
  }
}

export function clearToken() {
  try {
    window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    // rien à faire
  }
}

function notifyUnauthorized() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('auth:unauthorized'))
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const init = { method, headers }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }

  const response = await fetch(`${BASE_URL}${path}`, init)
  const text = await response.text()
  let payload = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text
    }
  }

  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && payload.message) ||
      `Erreur API (${response.status})`
    // Un 401 sur une requête authentifiée déconnecte automatiquement l'utilisateur.
    if (response.status === 401 && token) {
      clearToken()
      notifyUnauthorized()
    }
    throw new ApiError(response.status, message)
  }

  return payload
}

function toQuery(params) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === false) {
      return
    }
    search.set(key, String(value))
  })
  const query = search.toString()
  return query ? `?${query}` : ''
}

function normalizeProduct(product) {
  if (!product) return product
  const { _id, ...rest } = product
  return { ...rest, id: String(_id ?? product.id) }
}

function normalizeReview(review) {
  if (!review) return review
  const user = review.user
    ? {
        id: String(review.user._id ?? review.user.id),
        name: review.user.name,
      }
    : null
  return { ...review, id: String(review._id ?? review.id), user }
}

// --- Authentification ---
export function login(email, password) {
  return request('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
}

export function register({ name, email, password }) {
  return request('/auth/register', {
    method: 'POST',
    body: { name, email, password },
  })
}

export async function getMe() {
  const data = await request('/auth/me')
  return data
}

// --- Produits ---
export async function getProducts(params = {}) {
  const data = await request(`/products${toQuery(params)}`)
  return {
    data: (data.data || []).map(normalizeProduct),
    page: data.page,
    total: data.total,
    pages: data.pages,
  }
}

export async function getCategories() {
  const data = await request('/products/categories')
  return data.data || []
}

export async function getProductById(id) {
  const data = await request(`/products/${id}`)
  return normalizeProduct(data.data)
}

export async function createProduct(payload) {
  const data = await request('/products', { method: 'POST', body: payload })
  return normalizeProduct(data.data)
}

export async function updateProduct(id, payload) {
  const data = await request(`/products/${id}`, { method: 'PUT', body: payload })
  return normalizeProduct(data.data)
}

export function deleteProduct(id) {
  return request(`/products/${id}`, { method: 'DELETE' })
}

// --- Avis ---
export async function getProductReviews(id, { limit = 5, cursor } = {}) {
  const data = await request(`/products/${id}/reviews${toQuery({ limit, cursor })}`)
  return {
    data: (data.data || []).map(normalizeReview),
    nextCursor: data.nextCursor ?? null,
  }
}

export async function createReview(productId, { rating, comment }) {
  const data = await request(`/products/${productId}/reviews`, {
    method: 'POST',
    body: { rating: Number(rating), comment: comment || '' },
  })
  return normalizeReview(data.data)
}

export function deleteReview(id) {
  return request(`/reviews/${id}`, { method: 'DELETE' })
}

// --- Favoris ---
export async function getFavorites() {
  const data = await request('/users/me/favorites')
  return (data.data || []).map(normalizeProduct)
}

export function addFavorite(productId) {
  return request(`/users/me/favorites/${productId}`, { method: 'POST' })
}

export function removeFavorite(productId) {
  return request(`/users/me/favorites/${productId}`, { method: 'DELETE' })
}

// --- Commandes ---
export async function createOrder(items) {
  const data = await request('/orders', {
    method: 'POST',
    body: {
      items: items.map((item) => ({
        productId: String(item.productId),
        quantity: Number(item.quantity),
      })),
    },
  })
  return data.data
}

export async function getOrders() {
  const data = await request('/orders')
  return data.data || []
}

// --- Statistiques (administrateur) ---
export async function getTopCustomers() {
  const data = await request('/stats/top-customers')
  return data.data || []
}

export async function getSalesByCategory() {
  const data = await request('/stats/sales-by-category')
  return data.data || []
}

export async function getMonthlyRevenue(year) {
  const data = await request(`/stats/monthly-revenue${toQuery({ year })}`)
  return data.data || []
}
