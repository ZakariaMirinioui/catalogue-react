require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Review = require('../models/Review');

const USER_COUNT = Number(process.env.SEED_USERS || 50);
const REVIEW_COUNT = Number(process.env.SEED_REVIEWS || 300);
const ORDER_COUNT = Number(process.env.SEED_ORDERS || 200);
const PRODUCT_COUNT = Number(process.env.SEED_PRODUCTS || 30);
const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS || 10);

const ADMIN_NAME = process.env.ADMIN_NAME || 'Administrateur';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@catalogue.test').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin123!';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'User123!';

const COMMENTS = [
  'Très bon produit, conforme à la description.',
  'Qualité correcte pour le prix.',
  'Livraison rapide et emballage soigné.',
  'Je recommande sans hésiter.',
  'Bon rapport qualité-prix.',
  'Un peu déçu par la finition.',
  'Excellent, je rachèterai.',
  'Fonctionne parfaitement au quotidien.',
  'Produit simple et efficace.',
  'Correspond exactement à mes attentes.',
];

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDate(startMs, endMs) {
  return new Date(startMs + Math.random() * (endMs - startMs));
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function fetchDummyProducts(limit) {
  const response = await fetch(`https://dummyjson.com/products?limit=${limit}`);
  if (!response.ok) {
    throw new Error(`DummyJSON a répondu avec le code ${response.status}.`);
  }
  const payload = await response.json();
  return payload.products.map((product) => ({
    title: product.title,
    description: product.description,
    category: product.category,
    price: product.price,
    stock: Number.isFinite(product.stock) && product.stock >= 0 ? product.stock : 10,
    rating: 0,
    ratingCount: 0,
    thumbnail: product.thumbnail || '',
  }));
}

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Le seed est interdit en production.');
  }

  await connectDB();

  if (mongoose.connection.name !== 'catalogue' && process.env.SEED_ALLOW_ANY_DB !== 'true') {
    throw new Error(
      `Seed refusé sur la base « ${mongoose.connection.name} » (attendu : catalogue).`
    );
  }

  console.log('Nettoyage des collections...');
  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
  ]);

  // --- Produits (DummyJSON) ---
  const productDocs = await fetchDummyProducts(PRODUCT_COUNT);
  const products = await Product.insertMany(productDocs);
  console.log(`${products.length} produits insérés.`);

  // --- Utilisateurs : un seul hash bcrypt réutilisé pour les comptes de démonstration ---
  const demoHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);
  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS);

  const users = [];
  for (let i = 1; i <= USER_COUNT - 1; i += 1) {
    users.push({
      name: `Utilisateur ${String(i).padStart(2, '0')}`,
      email: `user${String(i).padStart(2, '0')}@catalogue.test`,
      password: demoHash,
      role: 'user',
      favorites: [],
    });
  }
  users.push({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: adminHash,
    role: 'admin',
    favorites: [],
  });

  const createdUsers = await User.insertMany(users);
  const admin = createdUsers.find((user) => user.email === ADMIN_EMAIL);
  const demoUsers = createdUsers.filter((user) => user.role === 'user');
  console.log(`${createdUsers.length} utilisateurs insérés (dont 1 administrateur).`);

  // --- Avis : 300 paires (produit, utilisateur) uniques ---
  const now = Date.now();
  const twelveMonthsAgo = now - 365 * 24 * 60 * 60 * 1000;
  const seenPairs = new Set();
  const reviewDocs = [];

  while (reviewDocs.length < REVIEW_COUNT) {
    const product = products[randomInt(0, products.length - 1)];
    const user = demoUsers[randomInt(0, demoUsers.length - 1)];
    const pairKey = `${product._id}-${user._id}`;
    if (seenPairs.has(pairKey)) {
      continue;
    }
    seenPairs.add(pairKey);

    const createdAt = randomDate(twelveMonthsAgo, now);
    reviewDocs.push({
      product: product._id,
      user: user._id,
      rating: randomInt(1, 5),
      comment: COMMENTS[randomInt(0, COMMENTS.length - 1)],
      createdAt,
      updatedAt: createdAt,
    });
  }

  // Tri par date croissante AVANT de générer les _id : l'ordre des _id suit celui des dates.
  reviewDocs.sort((a, b) => a.createdAt - b.createdAt);
  for (const review of reviewDocs) {
    review._id = new mongoose.Types.ObjectId();
  }

  // Attendre la création des index (dont l'index unique) avant d'insérer.
  await Review.init();
  const reviewIndexes = await Review.collection.indexes();
  console.log('Index de Review :');
  console.log(JSON.stringify(reviewIndexes, null, 2));

  // Insertion directe pour désactiver les timestamps automatiques de Mongoose.
  await Review.collection.insertMany(reviewDocs);
  console.log(`${reviewDocs.length} avis insérés (paires produit/utilisateur uniques).`);

  // --- Commandes : 200 commandes réparties sur 12 mois ---
  const statuses = shuffle([
    ...Array.from({ length: Math.floor(ORDER_COUNT * 0.2) }, () => 'pending'),
    ...Array.from({ length: Math.floor(ORDER_COUNT * 0.4) }, () => 'paid'),
    ...Array.from({ length: ORDER_COUNT - Math.floor(ORDER_COUNT * 0.2) - Math.floor(ORDER_COUNT * 0.4) }, () => 'shipped'),
  ]);

  const orderDocs = [];
  for (let i = 0; i < ORDER_COUNT; i += 1) {
    const user = demoUsers[randomInt(0, demoUsers.length - 1)];
    const lineCount = randomInt(1, 4);
    const chosen = shuffle(products).slice(0, lineCount);

    const items = chosen.map((product) => ({
      product: product._id,
      title: product.title,
      unitPrice: product.price,
      quantity: randomInt(1, 3),
    }));

    const total =
      Math.round(
        items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) * 100
      ) / 100;
    const createdAt = randomDate(twelveMonthsAgo, now);

    orderDocs.push({
      _id: new mongoose.Types.ObjectId(),
      user: user._id,
      items,
      total,
      status: statuses[i],
      createdAt,
      updatedAt: createdAt,
    });
  }

  await Order.init();
  await Order.collection.insertMany(orderDocs);
  console.log(`${orderDocs.length} commandes insérées sur 12 mois.`);

  // --- Recalcul des notes par agrégation ---
  const stats = await Review.aggregate([
    {
      $group: {
        _id: '$product',
        rating: { $avg: '$rating' },
        ratingCount: { $sum: 1 },
      },
    },
  ]);
  const byProduct = new Map(stats.map((item) => [String(item._id), item]));

  await Product.bulkWrite(
    products.map((product) => {
      const item = byProduct.get(String(product._id));
      return {
        updateOne: {
          filter: { _id: product._id },
          update: {
            $set: {
              rating: item ? Math.round(item.rating * 10) / 10 : 0,
              ratingCount: item ? item.ratingCount : 0,
            },
          },
        },
      };
    })
  );

  // --- Vérifications finales ---
  const [userCount, productCount, orderCount, reviewCount] = await Promise.all([
    User.countDocuments(),
    Product.countDocuments(),
    Order.countDocuments(),
    Review.countDocuments(),
  ]);

  const statusCounts = await Order.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  const adminWithPassword = await User.findOne({ email: ADMIN_EMAIL }).select('+password');
  const adminWorks = adminWithPassword
    ? await bcrypt.compare(ADMIN_PASSWORD, adminWithPassword.password)
    : false;

  console.log('--- Résumé du seed ---');
  console.log(
    JSON.stringify(
      {
        base: mongoose.connection.name,
        utilisateurs: userCount,
        produits: productCount,
        avis: reviewCount,
        commandes: orderCount,
        statutsCommandes: Object.fromEntries(statusCounts.map((s) => [s._id, s.count])),
        adminEmail: ADMIN_EMAIL,
        adminMotDePasseValide: adminWorks,
        motDePasseUtilisateursDemo: DEMO_PASSWORD,
        dateMinAvis: reviewDocs[0].createdAt.toISOString(),
        dateMaxAvis: reviewDocs[reviewDocs.length - 1].createdAt.toISOString(),
        ordreIdSuitDates:
          String(reviewDocs[0]._id) < String(reviewDocs[reviewDocs.length - 1]._id),
      },
      null,
      2
    )
  );

  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error('Échec du seed :', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
