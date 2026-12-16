const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../app');
const User = require('../src/models/User');
const Product = require('../src/models/Product');

let counter = 0;

function uniqueEmail(prefix = 'user') {
  counter += 1;
  return `${prefix}${counter}@test.local`;
}

async function createUser(overrides = {}) {
  const password = overrides.password || 'Password123!';
  const hash = await bcrypt.hash(password, 4);
  const user = await User.create({
    name: overrides.name || 'Utilisateur Test',
    email: overrides.email || uniqueEmail(),
    password: hash,
    role: overrides.role || 'user',
  });
  return { user, password };
}

async function createAdmin(overrides = {}) {
  return createUser({ ...overrides, role: 'admin' });
}

async function login(email, password) {
  const response = await request(app).post('/api/v1/auth/login').send({ email, password });
  return response.body.token;
}

async function authHeader(user, password) {
  const token = await login(user.email, password);
  return { Authorization: `Bearer ${token}` };
}

async function createProduct(overrides = {}) {
  return Product.create({
    title: overrides.title || `Produit ${uniqueEmail('p')}`,
    description: overrides.description || 'Description de test',
    category: overrides.category || 'test',
    price: overrides.price !== undefined ? overrides.price : 100,
    stock: overrides.stock !== undefined ? overrides.stock : 10,
    thumbnail: overrides.thumbnail || 'https://example.test/image.png',
    ...overrides,
  });
}

module.exports = {
  app,
  request,
  createUser,
  createAdmin,
  login,
  authHeader,
  createProduct,
  uniqueEmail,
};
