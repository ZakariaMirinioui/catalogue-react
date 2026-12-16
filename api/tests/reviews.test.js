const {
  app,
  request,
  createUser,
  createAdmin,
  authHeader,
  createProduct,
} = require('./helpers');
const Review = require('../src/models/Review');
const Product = require('../src/models/Product');
const User = require('../src/models/User');

describe('API des avis', () => {
  test('POST /products/:id/reviews crée un avis (201) et recalcule rating et ratingCount par agrégation', async () => {
    const product = await createProduct({ rating: 0, ratingCount: 0 });
    const first = await createUser();
    const second = await createUser();
    const firstHeaders = await authHeader(first.user, first.password);
    const secondHeaders = await authHeader(second.user, second.password);

    const created1 = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(firstHeaders)
      .send({ rating: 3, comment: 'Correct' });
    expect(created1.status).toBe(201);
    expect(created1.body.data).toMatchObject({ rating: 3, comment: 'Correct' });
    expect(created1.body.data.user).toEqual({
      _id: first.user._id.toString(),
      name: first.user.name,
    });
    expect(created1.body.data.user.password).toBeUndefined();

    let stored = await Product.findById(product._id);
    expect(stored.rating).toBe(3);
    expect(stored.ratingCount).toBe(1);

    const created2 = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(secondHeaders)
      .send({ rating: 5, comment: 'Excellent' });
    expect(created2.status).toBe(201);

    stored = await Product.findById(product._id);
    expect(stored.rating).toBe(4);
    expect(stored.ratingCount).toBe(2);
  });

  test('POST /products/:id/reviews renvoie 400 (note 6), 401 (sans jeton), 404 (produit inconnu)', async () => {
    const product = await createProduct();
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);

    const outOfRange = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(headers)
      .send({ rating: 6 });
    expect(outOfRange.status).toBe(400);
    expect(outOfRange.body.errors.length).toBeGreaterThanOrEqual(1);

    const notInteger = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(headers)
      .send({ rating: 3.5 });
    expect(notInteger.status).toBe(400);

    const tooLong = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(headers)
      .send({ rating: 4, comment: 'a'.repeat(501) });
    expect(tooLong.status).toBe(400);

    const anonymous = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .send({ rating: 4 });
    expect(anonymous.status).toBe(401);

    const missingProduct = await request(app)
      .post('/api/v1/products/aaaaaaaaaaaaaaaaaaaaaaaa/reviews')
      .set(headers)
      .send({ rating: 4 });
    expect(missingProduct.status).toBe(404);

    const invalidProduct = await request(app)
      .post('/api/v1/products/pas-un-id/reviews')
      .set(headers)
      .send({ rating: 4 });
    expect(invalidProduct.status).toBe(400);

    expect(await Review.countDocuments()).toBe(0);
  });

  test('POST /products/:id/reviews renvoie 409 pour un doublon (index unique) sans modifier la note', async () => {
    const product = await createProduct();
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);

    const first = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(headers)
      .send({ rating: 4 });
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(headers)
      .send({ rating: 2 });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.message).toMatch(/déjà noté/i);

    expect(await Review.countDocuments()).toBe(1);
    const stored = await Product.findById(product._id);
    expect(stored).toMatchObject({ rating: 4, ratingCount: 1 });

    // L'unicité est bien portée par un index unique composé.
    await Review.init();
    const indexes = await Review.collection.indexes();
    const uniqueIndex = indexes.find(
      (index) => index.unique && index.key.product === 1 && index.key.user === 1
    );
    expect(uniqueIndex).toBeDefined();
  });

  test('DELETE /reviews/:id répond 403 pour un autre utilisateur et 204 pour le propriétaire ; la note est recalculée', async () => {
    const product = await createProduct();
    const owner = await createUser();
    const other = await createUser();
    const ownerHeaders = await authHeader(owner.user, owner.password);
    const otherHeaders = await authHeader(other.user, other.password);

    const created = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(ownerHeaders)
      .send({ rating: 5 });
    expect(created.status).toBe(201);
    const reviewId = created.body.data._id;

    const forbidden = await request(app)
      .delete(`/api/v1/reviews/${reviewId}`)
      .set(otherHeaders);
    expect(forbidden.status).toBe(403);
    expect(await Review.countDocuments()).toBe(1);

    const unauthorized = await request(app).delete(`/api/v1/reviews/${reviewId}`);
    expect(unauthorized.status).toBe(401);

    const removed = await request(app)
      .delete(`/api/v1/reviews/${reviewId}`)
      .set(ownerHeaders);
    expect(removed.status).toBe(204);
    expect(await Review.countDocuments()).toBe(0);

    const stored = await Product.findById(product._id);
    expect(stored).toMatchObject({ rating: 0, ratingCount: 0 });

    const missing = await request(app)
      .delete(`/api/v1/reviews/${reviewId}`)
      .set(ownerHeaders);
    expect(missing.status).toBe(404);

    const invalid = await request(app)
      .delete('/api/v1/reviews/pas-un-id')
      .set(ownerHeaders);
    expect(invalid.status).toBe(400);
  });

  test('un administrateur peut supprimer l’avis d’un autre utilisateur', async () => {
    const product = await createProduct();
    const owner = await createUser();
    const admin = await createAdmin();
    const ownerHeaders = await authHeader(owner.user, owner.password);
    const adminHeaders = await authHeader(admin.user, admin.password);

    const created = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(ownerHeaders)
      .send({ rating: 2 });

    const removed = await request(app)
      .delete(`/api/v1/reviews/${created.body.data._id}`)
      .set(adminHeaders);
    expect(removed.status).toBe(204);
    expect(await Review.countDocuments()).toBe(0);
  });

  test('GET /products/:id/reviews pagine par curseur (_id décroissant) et nextCursor vaut null en fin de liste', async () => {
    const product = await createProduct();
    const otherProduct = await createProduct();
    const users = [];
    for (let i = 0; i < 5; i += 1) {
      const created = await createUser({ name: `Auteur ${i}` });
      users.push(created.user);
    }

    const createdReviews = [];
    for (let i = 0; i < 5; i += 1) {
      createdReviews.push(
        await Review.create({
          product: product._id,
          user: users[i]._id,
          rating: (i % 5) + 1,
          comment: `Avis ${i}`,
        })
      );
    }
    // Un avis d'un autre produit ne doit jamais apparaître.
    await Review.create({ product: otherProduct._id, user: users[0]._id, rating: 5 });

    const expectedOrder = [...createdReviews]
      .sort((a, b) => String(b._id).localeCompare(String(a._id)))
      .map((review) => String(review._id));

    const page1 = await request(app).get(`/api/v1/products/${product._id}/reviews?limit=2`);
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.nextCursor).not.toBeNull();
    expect(page1.body.data[0].user).not.toHaveProperty('password');
    expect(Object.keys(page1.body.data[0].user).sort()).toEqual(['_id', 'name']);

    const page2 = await request(app)
      .get(`/api/v1/products/${product._id}/reviews?limit=2&cursor=${page1.body.nextCursor}`);
    expect(page2.status).toBe(200);
    expect(page2.body.data).toHaveLength(2);
    expect(page2.body.nextCursor).not.toBeNull();

    const page3 = await request(app)
      .get(`/api/v1/products/${product._id}/reviews?limit=2&cursor=${page2.body.nextCursor}`);
    expect(page3.status).toBe(200);
    expect(page3.body.data).toHaveLength(1);
    expect(page3.body.nextCursor).toBeNull();

    const receivedIds = [
      ...page1.body.data,
      ...page2.body.data,
      ...page3.body.data,
    ].map((review) => String(review._id));
    expect(receivedIds).toEqual(expectedOrder);
    expect(new Set(receivedIds).size).toBe(5);

    const duplicate = await request(app)
      .get(`/api/v1/products/${product._id}/reviews?cursor=invalide`);
    expect(duplicate.status).toBe(400);

    const missing = await request(app).get(
      '/api/v1/products/aaaaaaaaaaaaaaaaaaaaaaaa/reviews'
    );
    expect(missing.status).toBe(404);
  });

  test('le mot de passe haché n’apparaît jamais dans les réponses liées aux utilisateurs', async () => {
    const product = await createProduct();
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);
    await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(headers)
      .send({ rating: 4 });

    const list = await request(app).get(`/api/v1/products/${product._id}/reviews`);
    expect(JSON.stringify(list.body)).not.toMatch(/password|\$2[aby]\$/);

    const stored = await User.findById(user._id).select('+password');
    expect(JSON.stringify(list.body)).not.toContain(stored.password);
  });
});
