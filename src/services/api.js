// Service d'accès à l'API publique DummyJSON (fetch + async/await)
const BASE_URL = 'https://dummyjson.com'

// Fonction utilitaire : lance une erreur si la réponse HTTP n'est pas "ok"
async function request(path) {
  const response = await fetch(`${BASE_URL}${path}`)
  if (!response.ok) {
    throw new Error(`Erreur API (${response.status})`)
  }
  return response.json()
}

// Liste des produits : GET /products
export async function getProducts() {
  const data = await request('/products?limit=30')
  return data.products
}

// Produit par ID : GET /products/:id
export function getProductById(id) {
  return request(`/products/${id}`)
}
