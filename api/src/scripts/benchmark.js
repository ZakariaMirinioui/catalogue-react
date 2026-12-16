require('dotenv').config();

const mongoose = require('mongoose');

const URI = process.env.MONGO_URI_BENCH;
const PRODUCT_COUNT = 50000;
const BATCH_SIZE = 1000;
const REVIEW_COUNT = 5000;
const TARGET_CATEGORY = 'electronics';

if (!URI) {
  console.error('MONGO_URI_BENCH est manquant.');
  process.exit(1);
}

// Générateur pseudo-aléatoire déterministe pour rendre le benchmark reproductible.
function mulberry32(seed) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function collectStages(plan, stages = []) {
  if (!plan || typeof plan !== 'object') {
    return stages;
  }
  if (plan.stage) {
    stages.push({
      stage: plan.stage,
      ...(plan.indexName ? { indexName: plan.indexName } : {}),
    });
  }
  for (const key of ['inputStage', 'outerStage', 'innerStage', 'leftChild', 'rightChild']) {
    if (plan[key]) {
      collectStages(plan[key], stages);
    }
  }
  if (Array.isArray(plan.inputStages)) {
    for (const child of plan.inputStages) {
      collectStages(child, stages);
    }
  }
  return stages;
}

// Mesure répétée côté client (médiane sur 7 exécutions) pour comparer avec Prisma.
async function measureRepeated(collection, filter, runs = 7) {
  const times = [];
  let returned = 0;
  for (let i = 0; i < runs; i += 1) {
    const start = process.hrtime.bigint();
    // eslint-disable-next-line no-await-in-loop
    const rows = await collection
      .find(filter)
      .sort({ price: 1 })
      .project({ _id: 1, title: 1, price: 1 })
      .toArray();
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
    times.push(Math.round(elapsedMs * 100) / 100);
    returned = rows.length;
  }
  const sorted = [...times].sort((a, b) => a - b);
  return {
    runs,
    tempsMs: sorted,
    medianeMs: sorted[Math.floor(sorted.length / 2)],
    lignesRetournees: returned,
  };
}

function summarizeExplain(explain) {
  const plan = explain.queryPlanner.winningPlan;
  const execution = explain.executionStats;
  const queryPlan =
    plan.queryPlan && plan.queryPlan.winningPlan
      ? plan.queryPlan.winningPlan
      : plan;
  return {
    stage: plan.stage,
    stages: collectStages(queryPlan),
    nReturned: execution.nReturned,
    totalKeysExamined: execution.totalKeysExamined,
    totalDocsExamined: execution.totalDocsExamined,
    executionTimeMillis: execution.executionTimeMillis,
    rejectedPlans: explain.queryPlanner.rejectedPlans
      ? explain.queryPlanner.rejectedPlans.length
      : 0,
  };
}

async function run() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Le benchmark est interdit en production.');
  }

  await mongoose.connect(URI, { autoIndex: false });
  const dbName = mongoose.connection.name;
  if (dbName !== 'catalogue_bench' && process.env.SEED_ALLOW_ANY_DB !== 'true') {
    throw new Error(`Benchmark refusé sur la base « ${dbName} » (attendu : catalogue_bench).`);
  }

  const db = mongoose.connection.db;
  const products = db.collection('products');
  const reviews = db.collection('reviews');

  await products.drop().catch(() => {});
  await reviews.drop().catch(() => {});

  const random = mulberry32(42);
  const categories = Array.from({ length: 20 }, (_, index) => `categorie-${String(index + 1).padStart(2, '0')}`);
  categories[0] = TARGET_CATEGORY;

  console.log(`Insertion de ${PRODUCT_COUNT} produits dans ${dbName} par lots de ${BATCH_SIZE}...`);
  const startInsert = Date.now();
  for (let offset = 0; offset < PRODUCT_COUNT; offset += BATCH_SIZE) {
    const batch = [];
    const count = Math.min(BATCH_SIZE, PRODUCT_COUNT - offset);
    for (let i = 0; i < count; i += 1) {
      const price = Math.round((100 + random() * 1000) * 100) / 100;
      batch.push({
        title: `Produit ${offset + i}`,
        description: `Description générée du produit ${offset + i}`,
        category: categories[Math.floor(random() * categories.length)],
        price,
        stock: Math.floor(random() * 200),
        rating: 0,
        ratingCount: 0,
        thumbnail: '',
        createdAt: new Date(Date.now() - Math.floor(random() * 365 * 24 * 3600 * 1000)),
        updatedAt: new Date(),
      });
    }
    // eslint-disable-next-line no-await-in-loop
    await products.insertMany(batch, { ordered: false });
  }
  console.log(`Insertion terminée en ${Date.now() - startInsert} ms.`);
  console.log(`Index avant mesure : ${JSON.stringify((await products.indexes()).map((index) => index.name))}`);

  const filter = { category: TARGET_CATEGORY, price: { $gte: 100, $lte: 800 } };
  const query = () => products.find(filter).sort({ price: 1 });

  // --- Mesure SANS index (seul l'index _id existe) ---
  const beforeExplain = await query().explain('executionStats');
  const before = summarizeExplain(beforeExplain);
  const beforeRepeated = await measureRepeated(products, filter);

  // --- Création de l'index composé { category: 1, price: 1 } ---
  console.log('Création de l’index { category: 1, price: 1 }...');
  const indexStart = Date.now();
  await products.createIndex({ category: 1, price: 1 }, { name: 'category_1_price_1' });
  console.log(`Index créé en ${Date.now() - indexStart} ms.`);

  const afterExplain = await query().explain('executionStats');
  const after = summarizeExplain(afterExplain);
  const afterRepeated = await measureRepeated(products, filter);

  // --- Index de pagination par curseur sur Review : { product: 1, _id: -1 } ---
  const productIds = Array.from({ length: 60 }, () => new mongoose.Types.ObjectId());
  const reviewDocs = [];
  const baseTime = Date.now() - REVIEW_COUNT * 1000;
  for (let i = 0; i < REVIEW_COUNT; i += 1) {
    const createdAt = new Date(baseTime + i * 1000);
    reviewDocs.push({
      _id: new mongoose.Types.ObjectId(),
      product: productIds[i % productIds.length],
      user: new mongoose.Types.ObjectId(),
      rating: (i % 5) + 1,
      comment: `Avis ${i}`,
      createdAt,
      updatedAt: createdAt,
    });
  }
  await reviews.insertMany(reviewDocs);

  const reviewIndexStart = Date.now();
  await reviews.createIndex({ product: 1, _id: -1 }, { name: 'product_1__id_-1' });
  console.log(`Index Review { product: 1, _id: -1 } créé en ${Date.now() - reviewIndexStart} ms.`);

  const targetProduct = productIds[0];
  const reviewQuery = reviews.find({ product: targetProduct }).sort({ _id: -1 }).limit(10);
  const reviewExplain = await reviewQuery.explain('executionStats');
  const reviewSummary = summarizeExplain(reviewExplain);

  const totalDocs = await products.countDocuments();
  const targetCategoryCount = await products.countDocuments({ category: TARGET_CATEGORY });

  console.log('--- Résumé du benchmark ---');
  console.log(JSON.stringify({
    base: dbName,
    produits: totalDocs,
    documentsCategorieCible: targetCategoryCount,
    filtre: filter,
    tri: { price: 1 },
    avantIndex: before,
    apresIndex: after,
    mesureRepeteeAvant: beforeRepeated,
    mesureRepeteeApres: afterRepeated,
    indexReview: {
      index: 'product_1__id_-1',
      requete: `product=${targetProduct} tri _id desc limit 10`,
      resume: reviewSummary,
    },
    indexProduits: (await products.indexes()).map((index) => index.name),
    indexAvis: (await reviews.indexes()).map((index) => index.name),
  }, null, 2));

  await mongoose.disconnect();
}

run().catch(async (error) => {
  console.error('Échec du benchmark :', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
