const base = 'http://localhost:3000/api/v1';

async function req(label, method, path, body, token) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // réponse non JSON
  }
  console.log(`${label} -> ${response.status} ${text.slice(0, 200)}`);
  return { status: response.status, body: json, text };
}

const suffix = Date.now();

const adminLogin = await req('POST /auth/login admin', 'POST', '/auth/login', {
  email: 'admin@catalogue.test',
  password: 'Admin123!',
});
const adminToken = adminLogin.body.token;

const register = await req('POST /auth/register', 'POST', '/auth/register', {
  name: 'Test Smoke',
  email: `smoke${suffix}@test.local`,
  password: 'Password123!',
});
const login = await req('POST /auth/login user', 'POST', '/auth/login', {
  email: `smoke${suffix}@test.local`,
  password: 'Password123!',
});
const userToken = login.body.token;

await req('GET /auth/me', 'GET', '/auth/me', undefined, userToken);

const products = await req('GET /products?limit=2&sort=price', 'GET', '/products?limit=2&sort=price');
const productId = products.body.data[0]._id;

await req('GET /products/:id/reviews?limit=2', 'GET', `/products/${productId}/reviews?limit=2`);

const newReview = await req('POST /products/:id/reviews', 'POST', `/products/${productId}/reviews`, {
  rating: 5,
  comment: 'Excellent produit',
}, userToken);
const reviewId = newReview.body.data._id;

await req('POST /products/:id/reviews doublon', 'POST', `/products/${productId}/reviews`, {
  rating: 4,
  comment: 'Doublon',
}, userToken);

await req('POST /products/:id/reviews note 6', 'POST', `/products/${productId}/reviews`, {
  rating: 6,
}, userToken);

await req('POST /products/:id/reviews sans jeton', 'POST', `/products/${productId}/reviews`, {
  rating: 4,
});

await req('POST /auth/register autre', 'POST', '/auth/register', {
  name: 'Autre',
  email: `other${suffix}@test.local`,
  password: 'Password123!',
});
const otherLogin = await req('POST /auth/login autre', 'POST', '/auth/login', {
  email: `other${suffix}@test.local`,
  password: 'Password123!',
});
const otherToken = otherLogin.body.token;

await req('DELETE /reviews/:id autre utilisateur', 'DELETE', `/reviews/${reviewId}`, undefined, otherToken);
await req('DELETE /reviews/:id proprietaire', 'DELETE', `/reviews/${reviewId}`, undefined, userToken);

await req('POST /users/me/favorites/:productId', 'POST', `/users/me/favorites/${productId}`, undefined, userToken);
await req('POST favori doublon (idempotent)', 'POST', `/users/me/favorites/${productId}`, undefined, userToken);
await req('GET /users/me/favorites', 'GET', '/users/me/favorites', undefined, userToken);
await req('DELETE /users/me/favorites/:productId', 'DELETE', `/users/me/favorites/${productId}`, undefined, userToken);

await req('GET /stats/top-customers user', 'GET', '/stats/top-customers', undefined, userToken);
await req('GET /stats/top-customers admin', 'GET', '/stats/top-customers', undefined, adminToken);
await req('GET /stats/sales-by-category admin', 'GET', '/stats/sales-by-category', undefined, adminToken);
await req('GET /stats/monthly-revenue?year=2026', 'GET', '/stats/monthly-revenue?year=2026', undefined, adminToken);
await req('GET /stats/monthly-revenue?year=abc', 'GET', '/stats/monthly-revenue?year=abc', undefined, adminToken);

await req('Injection body ($ne)', 'POST', '/auth/login', { email: { $ne: null }, password: 'x' });
await req('Injection query (price[$gt])', 'GET', '/products?price[$gt]=1');
await req('GET /products/pas-un-id', 'GET', '/products/pas-un-id');
await req('GET /products/inconnu', 'GET', '/products/aaaaaaaaaaaaaaaaaaaaaaaa');
