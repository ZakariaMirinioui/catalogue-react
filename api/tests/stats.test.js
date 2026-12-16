const {
  app,
  request,
  createUser,
  createAdmin,
  authHeader,
  createProduct,
} = require('./helpers');
const Order = require('../src/models/Order');

async function createOrderFor(user, products, status, createdAt, quantities = []) {
  const items = products.map((product, index) => ({
    product: product._id,
    title: product.title,
    unitPrice: product.price,
    quantity: quantities[index] || 1,
  }));
  const total =
    Math.round(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) * 100) / 100;

  const order = await Order.create({ user: user._id, items, total, status });
  if (createdAt) {
    await Order.collection.updateOne(
      { _id: order._id },
      { $set: { createdAt, updatedAt: createdAt } }
    );
  }
  return order;
}

async function setupStatsData() {
  const admin = await createAdmin();
  const adminHeaders = await authHeader(admin.user, admin.password);
  const user = await createUser();
  const userHeaders = await authHeader(user.user, user.password);

  const phone = await createProduct({ title: 'Téléphone', category: 'smartphones', price: 500 });
  const headphones = await createProduct({ title: 'Casque', category: 'audio', price: 100 });

  // Six clients avec des commandes payées ou expédiées, plus une commande en attente ignorée.
  const customers = [];
  for (let i = 1; i <= 6; i += 1) {
    const created = await createUser({ name: `Client ${i}`, email: `client${i}@stats.test` });
    customers.push(created.user);
    await createOrderFor(created.user, [phone], 'paid', new Date('2026-01-15T10:00:00Z'), [1]);
    await createOrderFor(created.user, [headphones], 'shipped', new Date('2026-02-10T10:00:00Z'), [1]);
  }
  // Le client 6 dépense beaucoup plus pour être premier.
  await createOrderFor(customers[5], [phone], 'paid', new Date('2026-03-05T10:00:00Z'), [10]);
  // Commande en attente : ne doit compter nulle part.
  await createOrderFor(customers[0], [phone], 'pending', new Date('2026-04-01T10:00:00Z'), [100]);

  return { adminHeaders, userHeaders, customers, phone, headphones };
}

describe('API des statistiques', () => {
  test('les routes /stats sont interdites sans jeton (401) et avec un compte user (403)', async () => {
    const { userHeaders } = await setupStatsData();

    for (const path of ['top-customers', 'sales-by-category', 'monthly-revenue']) {
      expect((await request(app).get(`/api/v1/stats/${path}`)).status).toBe(401);
      expect(
        (await request(app).get(`/api/v1/stats/${path}`).set(userHeaders)).status
      ).toBe(403);
    }
  });

  test('GET /stats/top-customers renvoie au plus 5 clients triés, sans password ni commande pending', async () => {
    const { adminHeaders } = await setupStatsData();

    const response = await request(app)
      .get('/api/v1/stats/top-customers')
      .set(adminHeaders);
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(5);

    const totals = response.body.data.map((entry) => entry.totalSpent);
    expect([...totals].sort((a, b) => b - a)).toEqual(totals);
    expect(response.body.data[0]).toMatchObject({
      name: 'Client 6',
      email: 'client6@stats.test',
      totalSpent: 5600,
      ordersCount: 3,
    });
    // Client 1 a une commande pending de 50000 qui ne doit pas être comptée.
    const first = response.body.data.find((entry) => entry.email === 'client1@stats.test');
    expect(first ? first.totalSpent : 600).toBe(600);

    const serialized = JSON.stringify(response.body);
    expect(serialized).not.toMatch(/password|\$2[aby]\$/);
    for (const entry of response.body.data) {
      expect(Object.keys(entry).sort()).toEqual([
        'email',
        'name',
        'ordersCount',
        'totalSpent',
        'userId',
      ]);
    }
  });

  test('GET /stats/sales-by-category agrège par catégorie avec $multiply et trie par revenu', async () => {
    const { adminHeaders } = await setupStatsData();

    const response = await request(app)
      .get('/api/v1/stats/sales-by-category')
      .set(adminHeaders);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      { category: 'smartphones', revenue: 8000, itemsSold: 16, ordersCount: 7 },
      { category: 'audio', revenue: 600, itemsSold: 6, ordersCount: 6 },
    ]);
    expect(JSON.stringify(response.body)).not.toMatch(/password|\$2[aby]\$/);
  });

  test('GET /stats/monthly-revenue agrège par mois, filtre par année et valide year', async () => {
    const { adminHeaders } = await setupStatsData();

    const response = await request(app)
      .get('/api/v1/stats/monthly-revenue')
      .set(adminHeaders);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      { month: '2026-01', revenue: 3000, ordersCount: 6 },
      { month: '2026-02', revenue: 600, ordersCount: 6 },
      { month: '2026-03', revenue: 5000, ordersCount: 1 },
    ]);

    const filtered = await request(app)
      .get('/api/v1/stats/monthly-revenue?year=2025')
      .set(adminHeaders);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toEqual([]);

    const bad = await request(app)
      .get('/api/v1/stats/monthly-revenue?year=abc')
      .set(adminHeaders);
    expect(bad.status).toBe(400);

    const outOfRange = await request(app)
      .get('/api/v1/stats/monthly-revenue?year=1999')
      .set(adminHeaders);
    expect(outOfRange.status).toBe(400);
  });
});
