import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const PRODUCT_COUNT = 50000;
const BATCH_SIZE = 5000;
const RUNS = 7;
const TARGET_CATEGORY = 'electronics';

const baseUrl = process.env.BENCH_DATABASE_URL || process.env.DATABASE_URL;
if (!baseUrl) {
  throw new Error('DATABASE_URL (ou BENCH_DATABASE_URL) est manquant.');
}
const benchUrl = process.env.BENCH_DATABASE_URL
  ? baseUrl
  : baseUrl.replace(/\/[^/?]+(\?|$)/, '/catalogue_sql_bench$1');
if (!benchUrl.includes('catalogue_sql_bench') && process.env.BENCH_ALLOW_ANY_DB !== 'true') {
  throw new Error(`Benchmark refusé : base cible inattendue (${benchUrl.replace(/:[^:@/]+@/, ':***@')}).`);
}

function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

async function main() {
  const adapter = new PrismaPg({ connectionString: benchUrl });
  const prisma = new PrismaClient({ adapter, log: [] });
  const pool = new Pool({ connectionString: benchUrl });

  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.review.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  const random = mulberry32(42);
  const categories = Array.from(
    { length: 20 },
    (_, index) => `categorie-${String(index + 1).padStart(2, '0')}`
  );
  categories[0] = TARGET_CATEGORY;

  console.log(`Insertion de ${PRODUCT_COUNT} produits dans catalogue_sql_bench par lots de ${BATCH_SIZE}...`);
  const startInsert = performance.now();
  let inserted = 0;
  while (inserted < PRODUCT_COUNT) {
    const count = Math.min(BATCH_SIZE, PRODUCT_COUNT - inserted);
    const batch = [];
    for (let i = 0; i < count; i += 1) {
      const id = inserted + i;
      const price = Math.round((100 + random() * 1000) * 100) / 100;
      batch.push({
        title: `Produit ${id}`,
        description: `Description générée du produit ${id}`,
        category: categories[Math.floor(random() * categories.length)],
        price,
        stock: Math.floor(random() * 200),
        rating: 0,
        ratingCount: 0,
        thumbnail: '',
        createdAt: new Date(Date.now() - Math.floor(random() * 365 * 24 * 3600 * 1000)),
      });
    }
    await prisma.product.createMany({ data: batch });
    inserted += count;
  }
  console.log(`Insertion terminée en ${Math.round(performance.now() - startInsert)} ms.`);

  const indexes = await prisma.$queryRaw<Array<{ indexname: string; indexdef: string }>>`
    SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'Product' ORDER BY indexname
  `;
  console.log(`Index PostgreSQL : ${JSON.stringify(indexes.map((index) => index.indexname))}`);

  const where = { category: TARGET_CATEGORY, price: { gte: 100, lte: 800 } };
  const times: number[] = [];
  let returned = 0;
  for (let run = 0; run < RUNS; run += 1) {
    const start = performance.now();
    const rows = await prisma.product.findMany({
      where,
      orderBy: { price: 'asc' },
      select: { id: true, title: true, price: true },
    });
    times.push(Math.round((performance.now() - start) * 100) / 100);
    returned = rows.length;
  }
  times.sort((a, b) => a - b);

  // Plan d'exécution réel via pg (requête paramétrée, sans concaténation SQL).
  const explainResult = await pool.query(
    `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
     SELECT id, title, price FROM "Product"
     WHERE category = $1 AND price >= $2 AND price <= $3
     ORDER BY price ASC`,
    [TARGET_CATEGORY, 100, 800]
  );
  const rawPlan = explainResult.rows[0]['QUERY PLAN'];
  const planRoot = Array.isArray(rawPlan) ? rawPlan[0] : rawPlan;

  const totalProducts = await prisma.product.count();
  const categoryProducts = await prisma.product.count({
    where: { category: TARGET_CATEGORY },
  });

  console.log('--- Résumé du benchmark SQL ---');
  console.log(
    JSON.stringify(
      {
        base: 'catalogue_sql_bench',
        produits: totalProducts,
        documentsCategorieCible: categoryProducts,
        filtre: where,
        tri: { price: 'asc' },
        prismaMesureRepetee: {
          runs: RUNS,
          tempsMs: times,
          medianeMs: median(times),
          lignesRetournees: returned,
        },
        explain: {
          planningTimeMs: planRoot['Planning Time'],
          executionTimeMs: planRoot['Execution Time'],
          plan: planRoot.Plan,
        },
      },
      (_key, value) => (typeof value === 'bigint' ? Number(value) : value),
      2
    )
  );

  await pool.end();
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error('Échec du benchmark SQL :', error);
  process.exit(1);
});
