const {
  app,
  request,
  createUser,
  authHeader,
  uniqueEmail,
} = require('./helpers');
const User = require('../src/models/User');
const bcrypt = require('bcrypt');

describe('Authentification', () => {
  test('POST /auth/register crée un compte (201) sans renvoyer le mot de passe', async () => {
    const email = uniqueEmail('register');
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice',
      email,
      password: 'Password123!',
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({ name: 'Alice', email, role: 'user' });
    expect(response.body.user.password).toBeUndefined();

    const stored = await User.findOne({ email }).select('+password');
    expect(stored.password).not.toBe('Password123!');
    expect(await bcrypt.compare('Password123!', stored.password)).toBe(true);
  });

  test('POST /auth/register renvoie 400 pour des données invalides', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: '',
      email: 'pas-un-email',
      password: 'court',
    });

    expect(response.status).toBe(400);
    expect(response.body.errors.length).toBeGreaterThanOrEqual(1);
  });

  test('POST /auth/register renvoie 409 pour un email déjà utilisé', async () => {
    const { user } = await createUser();

    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Doublon',
      email: user.email,
      password: 'Password123!',
    });

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/déjà utilisé/i);
  });

  test('POST /auth/login renvoie un jeton (200) et refuse les mauvais identifiants (401) avec le même message', async () => {
    const { user, password } = await createUser();

    const ok = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password });

    expect(ok.status).toBe(200);
    expect(typeof ok.body.token).toBe('string');
    expect(ok.body.user.email).toBe(user.email);
    expect(ok.body.user.password).toBeUndefined();

    const wrongPassword = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'MauvaisMotDePasse!' });
    const unknownEmail = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: uniqueEmail('inconnu'), password: 'Password123!' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
  });

  test('GET /auth/me exige un jeton (401) et renvoie le profil avec un jeton valide (200)', async () => {
    const { user, password } = await createUser();

    const unauthorized = await request(app).get('/api/v1/auth/me');
    expect(unauthorized.status).toBe(401);

    const headers = await authHeader(user, password);
    const response = await request(app).get('/api/v1/auth/me').set(headers);

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe(user.email);
    expect(response.body.user.password).toBeUndefined();
  });
});
