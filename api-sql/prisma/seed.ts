import 'dotenv/config';
import { randomBytes, scryptSync } from 'node:crypto';
import { createPrismaClient } from '../src/lib/prisma.js';

const prisma = createPrismaClient({ logQueries: false });

const USER_COUNT = 50;
const PRODUCT_COUNT = 30;
const REVIEW_COUNT = 300;
const ORDER_COUNT = 200;
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'User123!';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Administrateur';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@catalogue.test').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin123!';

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

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDate(startMs: number, endMs: number): Date {
  return new Date(startMs + Math.random() * (endMs - startMs));
}

async function fetchDummyProducts(limit: number) {
  const response = await fetch(`https://dummyjson.com/products?limit=${limit}`);
  if (!response.ok) {
    throw new Error(`DummyJSON a répondu avec le code ${response.status}.`);
  }
  const payload = (await response.json()) as {
    products: Array<{
      title: string;
      description: string;
      category: string;
      price: number;
      stock?: number;
      thumbnail?: string;
    }>;
  };
  return payload.products.map((product) => ({
    title: product.title,
    description: product.description,
    category: product.category,
    price: product.price,
    stock: Number.isFinite(product.stock) && (product.stock as number) >= 0 ? (product.stock as number) : 10,
    rating: 0,
    ratingCount: 0,
    thumbnail: product.thumbnail || '',
  }));
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Le seed SQL est interdit en production.');
  }

  console.log('Nettoyage des tables...');
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.review.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  // --- Produits depuis DummyJSON ---
  const productRows = await fetchDummyProducts(PRODUCT_COUNT);
  await prisma.product.createMany({ data: productRows });
  const products = await prisma.product.findMany({ orderBy: { id: 'asc' } });
  console.log(`${products.length} produits insérés.`);

  // --- Utilisateurs : un hash réutilisé pour les comptes de démo, un hash pour l'admin ---
  const demoHash = hashPassword(DEMO_PASSWORD);
  const adminHash = hashPassword(ADMIN_PASSWORD);
  const userRows = [];
  for (let i = 1; i < USER_COUNT; i += 1) {
    userRows.push({
      name: `Utilisateur ${String(i).padStart(2, '0')}`,
      email: `user${String(i).padStart(2, '0')}@catalogue.test`,
      password: demoHash,
      role: 'USER' as const,
    });
  }
  userRows.push({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: adminHash,
    role: 'ADMIN' as const,
  });
  await prisma.user.createMany({ data: userRows });
  const users = await prisma.user.findMany({
    where: { role: 'USER' },
    orderBy: { id: 'asc' },
    select: { id: true },
  });
  console.log(`${USER_COUNT} utilisateurs insérés (dont 1 administrateur).`);

  // --- Avis : 300 paires (produit, utilisateur) uniques ---
  const now = Date.now();
  const twelveMonthsAgo = now - 365 * 24 * 60 * 60 * 1000;
  const seenPairs = new Set<string>();
  const reviewRows: Array<{
    productId: number;
    userId: number;
    rating: number;
    comment: string;
    createdAt: Date;
  }> = [];

  while (reviewRows.length < REVIEW_COUNT) {
    const product = products[randomInt(0, products.length - 1)];
    const user = users[randomInt(0, users.length - 1)];
    const key = `${product.id}-${user.id}`;
    if (seenPairs.has(key)) {
      continue;
    }
    seenPairs.add(key);
    reviewRows.push({
      productId: product.id,
      userId: user.id,
      rating: randomInt(1, 5),
      comment: COMMENTS[randomInt(0, COMMENTS.length - 1)],
      createdAt: randomDate(twelveMonthsAgo, now),
    });
  }
  await prisma.review.createMany({ data: reviewRows });
  console.log(`${reviewRows.length} avis insérés (paires produit/utilisateur uniques).`);

  // --- Recalcul des notes par groupBy (équivalent SQL de l'agrégation Mongo) ---
  const reviewStats = await prisma.review.groupBy({
    by: ['productId'],
    _avg: { rating: true },
    _count: { _all: true },
  });
  const statsByProduct = new Map(reviewStats.map((stat) => [stat.productId, stat]));
  for (const product of products) {
    const stat = statsByProduct.get(product.id);
    await prisma.product.update({
      where: { id: product.id },
      data: {
        rating: stat && stat._avg.rating !== null ? Math.round(stat._avg.rating * 10) / 10 : 0,
        ratingCount: stat ? stat._count._all : 0,
      },
    });
  }
  console.log('Notes des produits recalculées.');

  // --- Commandes : 200 commandes réparties sur 12 mois ---
  const statuses = [
    ...Array.from({ length: Math.floor(ORDER_COUNT * 0.2) }, () => 'PENDING' as const),
    ...Array.from({ length: Math.floor(ORDER_COUNT * 0.4) }, () => 'PAID' as const),
    ...Array.from({ length: ORDER_COUNT - Math.floor(ORDER_COUNT * 0.2) - Math.floor(ORDER_COUNT * 0.4) }, () => 'SHIPPED' as const),
  ];
  for (let i = statuses.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [statuses[i], statuses[j]] = [statuses[j], statuses[i]];
  }

  for (let i = 0; i < ORDER_COUNT; i += 1) {
    const user = users[randomInt(0, users.length - 1)];
    const lineCount = randomInt(1, 4);
    const shuffled = [...products].sort(() => Math.random() - 0.5).slice(0, lineCount);
    const items = shuffled.map((product) => ({
      productId: product.id,
      title: product.title,
      unitPrice: product.price,
      quantity: randomInt(1, 3),
    }));
    const total =
      Math.round(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) * 100) / 100;
    await prisma.order.create({
      data: {
        userId: user.id,
        total,
        status: statuses[i],
        createdAt: randomDate(twelveMonthsAgo, now),
        items: { create: items },
      },
    });
  }
  console.log(`${ORDER_COUNT} commandes insérées sur 12 mois.`);

  const [userCount, productCount, reviewCount, orderCount, itemCount] = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.review.count(),
    prisma.order.count(),
    prisma.orderItem.count(),
  ]);
  const admin = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL } });
  console.log(
    JSON.stringify(
      {
        base: 'catalogue_sql',
        utilisateurs: userCount,
        produits: productCount,
        avis: reviewCount,
        commandes: orderCount,
        lignesCommande: itemCount,
        adminEmail: admin?.email,
        adminRole: admin?.role,
        motDePasseUtilisateursDemo: DEMO_PASSWORD,
      },
      null,
      2
    )
  );

  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error('Échec du seed SQL :', error);
  await prisma.$disconnect().catch(() => {});
  process.exit(1);
});
