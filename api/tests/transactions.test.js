const {
  app,
  request,
  createUser,
  authHeader,
  createProduct,
} = require('./helpers');
const Order = require('../src/models/Order');
const Product = require('../src/models/Product');

describe('Transactions de commande', () => {
  test('une commande dont le second produit est en rupture annule tout : aucune commande, stock du premier inchangé', async () => {
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);
    const first = await createProduct({ title: 'Premier produit', price: 50, stock: 5 });
    const second = await createProduct({ title: 'Produit en rupture', price: 30, stock: 0 });

    const response = await request(app)
      .post('/api/v1/orders')
      .set(headers)
      .send({
        items: [
          { productId: first._id.toString(), quantity: 2 },
          { productId: second._id.toString(), quantity: 1 },
        ],
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/stock insuffisant/i);
    expect(await Order.countDocuments()).toBe(0);

    const firstAfter = await Product.findById(first._id);
    const secondAfter = await Product.findById(second._id);
    expect(firstAfter.stock).toBe(5);
    expect(secondAfter.stock).toBe(0);
  });

  test('une quantité supérieure au stock sur le premier produit n’écrit rien', async () => {
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);
    const first = await createProduct({ title: 'Stock limité', price: 20, stock: 2 });
    const second = await createProduct({ title: 'Autre', price: 10, stock: 10 });

    const response = await request(app)
      .post('/api/v1/orders')
      .set(headers)
      .send({
        items: [
          { productId: first._id.toString(), quantity: 3 },
          { productId: second._id.toString(), quantity: 1 },
        ],
      });

    expect(response.status).toBe(400);
    expect(await Order.countDocuments()).toBe(0);
    expect((await Product.findById(first._id)).stock).toBe(2);
    expect((await Product.findById(second._id)).stock).toBe(10);
  });

  test('un produit inexistant renvoie 404 et annule la transaction', async () => {
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);
    const first = await createProduct({ stock: 4 });

    const response = await request(app)
      .post('/api/v1/orders')
      .set(headers)
      .send({
        items: [
          { productId: first._id.toString(), quantity: 1 },
          { productId: 'aaaaaaaaaaaaaaaaaaaaaaaa', quantity: 1 },
        ],
      });

    expect(response.status).toBe(404);
    expect(await Order.countDocuments()).toBe(0);
    expect((await Product.findById(first._id)).stock).toBe(4);
  });
});
