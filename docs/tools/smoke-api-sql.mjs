const base = process.env.SQL_API_URL || 'http://localhost:3001/api/v1';
const output = [];

async function req(label, method, path, body) {
  const headers = {};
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
  const line = `${label} -> ${response.status} ${text.slice(0, 240)}`;
  console.log(line);
  output.push(line);
  return { status: response.status, body: json, text };
}

await req('GET /health', 'GET', '/health');

const page1 = await req('GET /products?limit=5&sort=price', 'GET', '/products?limit=5&sort=price');
const page2 = await req(
  'GET /products?limit=5&sort=price&cursor=next',
  'GET',
  `/products?limit=5&sort=price&cursor=${page1.body.nextCursor}`
);
const ids1 = page1.body.data.map((p) => p.id);
const ids2 = page2.body.data.map((p) => p.id);
console.log(`Pagination produits : pages distinctes = ${ids1.every((id) => !ids2.includes(id))}`);
output.push(`Pagination produits : pages distinctes = ${ids1.every((id) => !ids2.includes(id))}`);

await req('GET /products?category=groceries&inStock=true&minPrice=1&maxPrice=20&q=green', 'GET', '/products?category=groceries&inStock=true&minPrice=1&maxPrice=20&q=green');
await req('GET /products?cursor=abc (400)', 'GET', '/products?cursor=abc');
await req('GET /products?minPrice=abc (400)', 'GET', '/products?minPrice=abc');

const reviews = await req('GET /products/1/reviews?limit=3', 'GET', '/products/1/reviews?limit=3');
const namesOnly = reviews.body.data.every(
  (r) => Object.keys(r.user).sort().join(',') === 'name'
);
console.log(`Avis : auteur limité à name = ${namesOnly}, aucun mot de passe = ${!reviews.text.includes('password')}`);
output.push(`Avis : auteur limité à name = ${namesOnly}, aucun mot de passe = ${!reviews.text.includes('password')}`);
if (reviews.body.nextCursor !== null) {
  await req('GET /products/1/reviews?limit=3&cursor=next', 'GET', `/products/1/reviews?limit=3&cursor=${reviews.body.nextCursor}`);
}
await req('GET /products/999999/reviews (404)', 'GET', '/products/999999/reviews');

const grouped = await req('GET /stats/top-customers?limit=5', 'GET', '/stats/top-customers?limit=5');
const raw = await req('GET /stats/top-customers/raw?limit=5', 'GET', '/stats/top-customers/raw?limit=5');
const identical = JSON.stringify(grouped.body.data) === JSON.stringify(raw.body.data);
console.log(`Top clients groupBy === $queryRaw : ${identical}, nombre = ${grouped.body.data.length}, sans password = ${!grouped.text.includes('password')}`);
output.push(`Top clients groupBy === $queryRaw : ${identical}, nombre = ${grouped.body.data.length}, sans password = ${!grouped.text.includes('password')}`);
await req('GET /stats/top-customers/raw?minTotal=1000&limit=3', 'GET', '/stats/top-customers/raw?minTotal=1000&limit=3');

const before = await req('GET /products?limit=50', 'GET', '/products?limit=50');
const stockBefore = new Map(before.body.data.map((p) => [p.id, p.stock]));
const p1 = before.body.data.find((p) => p.id === 1);
const p2 = before.body.data.find((p) => p.id === 2);

const created = await req('POST /orders (succès)', 'POST', '/orders', {
  userId: 1,
  items: [
    { productId: 1, quantity: 1 },
    { productId: 2, quantity: 2 },
  ],
});
const expectedTotal = Math.round((p1.price * 1 + p2.price * 2) * 100) / 100;
console.log(`Commande : total recalculé = ${created.body.data.total} (attendu ${expectedTotal})`);
output.push(`Commande : total recalculé = ${created.body.data.total} (attendu ${expectedTotal})`);

const after = await req('GET /products?limit=50 (stocks après commande)', 'GET', '/products?limit=50');
const stockAfter = new Map(after.body.data.map((p) => [p.id, p.stock]));
console.log(
  `Stocks : produit 1 ${stockBefore.get(1)} -> ${stockAfter.get(1)}, produit 2 ${stockBefore.get(2)} -> ${stockAfter.get(2)}`
);
output.push(
  `Stocks : produit 1 ${stockBefore.get(1)} -> ${stockAfter.get(1)}, produit 2 ${stockBefore.get(2)} -> ${stockAfter.get(2)}`
);

const failed = await req('POST /orders (stock insuffisant, rollback)', 'POST', '/orders', {
  userId: 1,
  items: [
    { productId: 1, quantity: 1 },
    { productId: 2, quantity: 9999 },
  ],
});
const afterFailed = await req('GET /products?limit=50 (stocks après échec)', 'GET', '/products?limit=50');
const stockAfterFailed = new Map(afterFailed.body.data.map((p) => [p.id, p.stock]));
const unchanged =
  stockAfterFailed.get(1) === stockAfter.get(1) &&
  stockAfterFailed.get(2) === stockAfter.get(2) &&
  failed.status === 400;
console.log(
  `Rollback : produit 1 inchangé = ${stockAfterFailed.get(1) === stockAfter.get(1)}, produit 2 inchangé = ${stockAfterFailed.get(2) === stockAfter.get(2)}`
);
output.push(
  `Rollback : produit 1 inchangé = ${stockAfterFailed.get(1) === stockAfter.get(1)}, produit 2 inchangé = ${stockAfterFailed.get(2) === stockAfter.get(2)}`
);

await req('POST /orders (produit inconnu, 404)', 'POST', '/orders', {
  userId: 1,
  items: [{ productId: 999999, quantity: 1 }],
});
await req('POST /orders (corps invalide, 400)', 'POST', '/orders', { userId: 1, items: [] });
