const {
  app,
  request,
  createUser,
  authHeader,
  createProduct,
} = require('./helpers');
const User = require('../src/models/User');

describe('API des favoris', () => {
  test('POST /users/me/favorites/:productId ajoute un favori sans doublon et GET le retourne avec populate limité', async () => {
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);
    const product = await createProduct({
      title: 'Casque favori',
      price: 120,
      stock: 4,
      category: 'audio',
      description: 'Description complète',
    });

    const first = await request(app)
      .post(`/api/v1/users/me/favorites/${product._id}`)
      .set(headers);
    expect(first.status).toBe(200);
    expect(first.body.data.map(String)).toEqual([product._id.toString()]);

    const duplicate = await request(app)
      .post(`/api/v1/users/me/favorites/${product._id}`)
      .set(headers);
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.data).toHaveLength(1);

    const stored = await User.findById(user._id);
    expect(stored.favorites).toHaveLength(1);

    const list = await request(app).get('/api/v1/users/me/favorites').set(headers);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]).toMatchObject({
      _id: product._id.toString(),
      title: 'Casque favori',
      price: 120,
      thumbnail: product.thumbnail,
    });
    expect(Object.keys(list.body.data[0]).sort()).toEqual([
      '_id',
      'price',
      'thumbnail',
      'title',
    ]);
    expect(list.body.data[0]).not.toHaveProperty('description');
    expect(list.body.data[0]).not.toHaveProperty('stock');
  });

  test('DELETE /users/me/favorites/:productId retire le favori (204) et un retrait absent reste idempotent', async () => {
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);
    const product = await createProduct();

    await request(app).post(`/api/v1/users/me/favorites/${product._id}`).set(headers);
    const removed = await request(app)
      .delete(`/api/v1/users/me/favorites/${product._id}`)
      .set(headers);
    expect(removed.status).toBe(204);

    const list = await request(app).get('/api/v1/users/me/favorites').set(headers);
    expect(list.body.data).toEqual([]);

    const removedAgain = await request(app)
      .delete(`/api/v1/users/me/favorites/${product._id}`)
      .set(headers);
    expect(removedAgain.status).toBe(204);
  });

  test('les routes de favoris exigent un jeton (401), valident l’identifiant (400) et le produit (404)', async () => {
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);

    expect((await request(app).get('/api/v1/users/me/favorites')).status).toBe(401);
    expect(
      (
        await request(app).post(
          '/api/v1/users/me/favorites/aaaaaaaaaaaaaaaaaaaaaaaa'
        )
      ).status
    ).toBe(401);

    expect(
      (
        await request(app)
          .post('/api/v1/users/me/favorites/pas-un-id')
          .set(headers)
      ).status
    ).toBe(400);

    expect(
      (
        await request(app)
          .post('/api/v1/users/me/favorites/aaaaaaaaaaaaaaaaaaaaaaaa')
          .set(headers)
      ).status
    ).toBe(404);

    expect(
      (
        await request(app)
          .delete('/api/v1/users/me/favorites/pas-un-id')
          .set(headers)
      ).status
    ).toBe(400);
  });

  test('les favoris sont propres à chaque utilisateur', async () => {
    const first = await createUser();
    const second = await createUser();
    const firstHeaders = await authHeader(first.user, first.password);
    const secondHeaders = await authHeader(second.user, second.password);
    const product = await createProduct();

    await request(app).post(`/api/v1/users/me/favorites/${product._id}`).set(firstHeaders);

    const secondList = await request(app)
      .get('/api/v1/users/me/favorites')
      .set(secondHeaders);
    expect(secondList.body.data).toEqual([]);
  });
});
