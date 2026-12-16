const {
  app,
  request,
  createUser,
  createAdmin,
  authHeader,
  createProduct,
} = require('./helpers');
const Order = require('../src/models/Order');
const Product = require('../src/models/Product');

describe('API des commandes', () => {
  test('POST /orders crée une commande, recalcule le total et décrémente le stock', async () => {
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);
    const first = await createProduct({ title: 'Clavier', price: 40, stock: 5 });
    const second = await createProduct({ title: 'Souris', price: 15, stock: 8 });

    const response = await request(app)
      .post('/api/v1/orders')
      .set(headers)
      .send({
        items: [
          { productId: first._id.toString(), quantity: 2 },
          { productId: second._id.toString(), quantity: 1 },
        ],
        total: 0.01,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.total).toBe(95);
    expect(response.body.data.items).toHaveLength(2);
    expect(response.body.data.items[0]).toMatchObject({
      title: 'Clavier',
      unitPrice: 40,
      quantity: 2,
    });

    const updatedFirst = await Product.findById(first._id);
    const updatedSecond = await Product.findById(second._id);
    expect(updatedFirst.stock).toBe(3);
    expect(updatedSecond.stock).toBe(7);
  });

  test('POST /orders refuse un stock insuffisant (400) sans créer de commande', async () => {
    const { user, password } = await createUser();
    const headers = await authHeader(user, password);
    const product = await createProduct({ title: 'Rare', price: 100, stock: 1 });

    const response = await request(app)
      .post('/api/v1/orders')
      .set(headers)
      .send({ items: [{ productId: product._id.toString(), quantity: 3 }] });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/stock insuffisant/i);
    expect(await Order.countDocuments()).toBe(0);

    const unchanged = await Product.findById(product._id);
    expect(unchanged.stock).toBe(1);
  });

  test('GET /orders limite un utilisateur à ses propres commandes et un admin voit tout', async () => {
    const owner = await createUser();
    const other = await createUser();
    const admin = await createAdmin();
    const ownerHeaders = await authHeader(owner.user, owner.password);
    const otherHeaders = await authHeader(other.user, other.password);
    const adminHeaders = await authHeader(admin.user, admin.password);
    const product = await createProduct({ price: 20, stock: 10 });

    const created = await request(app)
      .post('/api/v1/orders')
      .set(ownerHeaders)
      .send({ items: [{ productId: product._id.toString(), quantity: 1 }] });
    expect(created.status).toBe(201);

    const ownerList = await request(app).get('/api/v1/orders').set(ownerHeaders);
    expect(ownerList.body.data).toHaveLength(1);

    const otherList = await request(app).get('/api/v1/orders').set(otherHeaders);
    expect(otherList.body.data).toHaveLength(0);

    const adminList = await request(app).get('/api/v1/orders').set(adminHeaders);
    expect(adminList.body.data).toHaveLength(1);

    const orderId = created.body.data._id;
    const otherDetail = await request(app)
      .get(`/api/v1/orders/${orderId}`)
      .set(otherHeaders);
    expect(otherDetail.status).toBe(403);

    const ownerDetail = await request(app)
      .get(`/api/v1/orders/${orderId}`)
      .set(ownerHeaders);
    expect(ownerDetail.status).toBe(200);
  });
});
