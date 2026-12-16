const { app, request, createUser, authHeader } = require('./helpers');
const User = require('../src/models/User');

describe('Sécurité : injections NoSQL et expressions régulières', () => {
  test('POST /auth/login rejette une charge avec opérateur $ (400) sans authentifier', async () => {
    await createUser({ email: 'admin-like@test.local' });

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: { $ne: null }, password: 'x' });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/opérateur MongoDB interdit/i);
    expect(response.body.token).toBeUndefined();
  });

  test('rejette récursivement les clés $ et point dans le corps, la query et les tableaux', async () => {
    const nestedBody = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Test',
        email: 'nested@test.local',
        password: 'Password123!',
        profile: { 'adresse.principale': 'rue' },
      });
    expect(nestedBody.status).toBe(400);

    const dollarParam = await request(app).get('/api/v1/products?price[$gt]=1');
    expect(dollarParam.status).toBe(400);

    const dottedQuery = await request(app).get('/api/v1/products?title.name=abc');
    expect(dottedQuery.status).toBe(400);

    const arrayInjection = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'a@b.c', password: 'Password123!', extra: [{ $set: 1 }] });
    expect(arrayInjection.status).toBe(400);

    expect(await User.countDocuments()).toBe(0);
  });

  test('les payloads contenant des caractères regex dans q sont échappés et ne provoquent pas d’erreur', async () => {
    const response = await request(app).get(
      `/api/v1/products?q=${encodeURIComponent('.*(')}`
    );
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  test('le hash du mot de passe n’est jamais renvoyé par /auth/me ni /users', async () => {
    const user = await createUser();
    const admin = await createUser({ role: 'admin' });
    const userHeaders = await authHeader(user.user, user.password);
    const adminHeaders = await authHeader(admin.user, admin.password);

    const me = await request(app).get('/api/v1/auth/me').set(userHeaders);
    expect(me.status).toBe(200);
    expect(JSON.stringify(me.body)).not.toMatch(/password|\$2[aby]\$/);

    const users = await request(app).get('/api/v1/users').set(adminHeaders);
    expect(users.status).toBe(200);
    expect(JSON.stringify(users.body)).not.toMatch(/password|\$2[aby]\$/);
  });
});
