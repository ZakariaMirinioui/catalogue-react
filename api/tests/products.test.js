const {
  app,
  request,
  createUser,
  createAdmin,
  authHeader,
  createProduct,
} = require('./helpers');

describe('API des produits', () => {
  test('GET /products renvoie une liste paginée et filtrée', async () => {
    await createProduct({ title: 'iPhone 15', category: 'smartphones', price: 900 });
    await createProduct({ title: 'iPhone 14', category: 'smartphones', price: 700 });
    await createProduct({ title: 'Casque audio', category: 'audio', price: 150 });

    const all = await request(app).get('/api/v1/products?page=1&limit=2');
    expect(all.status).toBe(200);
    expect(all.body).toMatchObject({ page: 1, total: 3, pages: 2 });
    expect(all.body.data).toHaveLength(2);

    const filtered = await request(app)
      .get('/api/v1/products?category=smartphones&q=iphone&sort=price');
    expect(filtered.status).toBe(200);
    expect(filtered.body.total).toBe(2);
    expect(filtered.body.data[0].price).toBeLessThanOrEqual(filtered.body.data[1].price);
  });

  test('GET /products/:id renvoie 200, 404 et 400 pour un identifiant invalide', async () => {
    const product = await createProduct({ title: 'Produit détail' });

    const found = await request(app).get(`/api/v1/products/${product._id}`);
    expect(found.status).toBe(200);
    expect(found.body.data.title).toBe('Produit détail');

    const missing = await request(app).get('/api/v1/products/aaaaaaaaaaaaaaaaaaaaaaaa');
    expect(missing.status).toBe(404);

    const invalid = await request(app).get('/api/v1/products/pas-un-id');
    expect(invalid.status).toBe(400);
  });

  test('POST /products est interdit sans jeton (401) et avec un compte user (403)', async () => {
    const payload = {
      title: 'Nouveau',
      description: 'Description',
      category: 'test',
      price: 50,
      stock: 5,
    };

    const anonymous = await request(app).post('/api/v1/products').send(payload);
    expect(anonymous.status).toBe(401);

    const { user, password } = await createUser();
    const headers = await authHeader(user, password);
    const forbidden = await request(app).post('/api/v1/products').set(headers).send(payload);
    expect(forbidden.status).toBe(403);
  });

  test('POST /products crée un produit avec un compte admin (201) et valide les entrées (400)', async () => {
    const { user, password } = await createAdmin();
    const headers = await authHeader(user, password);

    const invalid = await request(app)
      .post('/api/v1/products')
      .set(headers)
      .send({ title: '', price: -5, stock: 1.5 });
    expect(invalid.status).toBe(400);

    const created = await request(app).post('/api/v1/products').set(headers).send({
      title: 'Produit admin',
      description: 'Créé par un admin',
      category: 'test',
      price: 25,
      stock: 4,
    });
    expect(created.status).toBe(201);
    expect(created.body.data.title).toBe('Produit admin');

    const id = created.body.data._id;
    const updated = await request(app)
      .put(`/api/v1/products/${id}`)
      .set(headers)
      .send({ price: 30 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.price).toBe(30);

    const removed = await request(app).delete(`/api/v1/products/${id}`).set(headers);
    expect(removed.status).toBe(204);
  });

  test('GET /products combine minPrice, maxPrice et inStock avec la pagination et la recherche', async () => {
    await createProduct({ title: 'Écouteurs pas cher', category: 'audio', price: 50, stock: 5 });
    await createProduct({ title: 'Écouteurs milieu', category: 'audio', price: 200, stock: 0 });
    await createProduct({ title: 'Écouteurs cher', category: 'audio', price: 700, stock: 2 });
    await createProduct({ title: 'Enceinte', category: 'audio', price: 300, stock: 3 });

    const between = await request(app).get(
      '/api/v1/products?minPrice=100&maxPrice=700&sort=price&page=1&limit=10'
    );
    expect(between.status).toBe(200);
    expect(between.body.total).toBe(3);
    expect(between.body.data.map((p) => p.price)).toEqual([200, 300, 700]);

    const inStock = await request(app).get(
      '/api/v1/products?minPrice=100&maxPrice=700&inStock=true&q=écouteurs'
    );
    expect(inStock.status).toBe(200);
    expect(inStock.body.total).toBe(1);
    expect(inStock.body.data[0].title).toBe('Écouteurs cher');

    const badRange = await request(app).get('/api/v1/products?minPrice=500&maxPrice=100');
    expect(badRange.status).toBe(400);

    const badPrice = await request(app).get('/api/v1/products?minPrice=abc');
    expect(badPrice.status).toBe(400);

    const badStock = await request(app).get('/api/v1/products?inStock=oui');
    expect(badStock.status).toBe(400);
  });

  test('GET /products/categories renvoie les catégories triées', async () => {
    await createProduct({ category: 'zeta' });
    await createProduct({ category: 'alpha' });

    const response = await request(app).get('/api/v1/products/categories');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(['alpha', 'zeta']);
  });
});
