import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Prisma, type OrderStatus } from './generated/prisma/client.js';
import { prisma } from './lib/prisma.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '10kb' }));

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function paramString(value: unknown, name: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new HttpError(400, `Le paramètre ${name} est invalide.`);
  }
  return value;
}

function parsePositiveInt(value: unknown, name: string): number | undefined {
  const raw = paramString(value, name);
  if (raw === undefined) {
    return undefined;
  }
  if (!/^\d+$/.test(raw)) {
    throw new HttpError(400, `Le paramètre ${name} est invalide.`);
  }
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new HttpError(400, `Le paramètre ${name} est invalide.`);
  }
  return parsed;
}

function parseNumber(value: unknown, name: string): number | undefined {
  const raw = paramString(value, name);
  if (raw === undefined) {
    return undefined;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new HttpError(400, `Le paramètre ${name} doit être un nombre positif.`);
  }
  return parsed;
}

function parseLimit(value: unknown, fallback: number): number {
  const raw = paramString(value, 'limit');
  if (raw === undefined) {
    return fallback;
  }
  if (!/^\d+$/.test(raw)) {
    throw new HttpError(400, 'Le paramètre limit est invalide.');
  }
  return Math.min(50, Math.max(1, Number(raw)));
}

function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res, next).catch(next);
  };
}

// --- GET /api/v1/health ---
app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'OK' });
});

// --- GET /api/v1/products : liste paginée par curseur (cursor + skip: 1) ---
app.get(
  '/api/v1/products',
  asyncHandler(async (req, res) => {
    const where: Prisma.ProductWhereInput = {};
    const category = paramString(req.query.category, 'category');
    if (category) {
      where.category = category;
    }

    const minPrice = parseNumber(req.query.minPrice, 'minPrice');
    const maxPrice = parseNumber(req.query.maxPrice, 'maxPrice');
    if (minPrice !== undefined || maxPrice !== undefined) {
      if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
        throw new HttpError(400, 'minPrice doit être inférieur ou égal à maxPrice.');
      }
      where.price = {
        ...(minPrice !== undefined ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
      };
    }

    const inStock = paramString(req.query.inStock, 'inStock');
    if (inStock !== undefined) {
      if (inStock !== 'true' && inStock !== 'false') {
        throw new HttpError(400, 'inStock doit valoir true ou false.');
      }
      if (inStock === 'true') {
        where.stock = { gt: 0 };
      }
    }

    const q = paramString(req.query.q, 'q');
    if (q) {
      where.title = { startsWith: q, mode: 'insensitive' };
    }

    const sort = paramString(req.query.sort, 'sort') || 'id';
    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      sort === 'price'
        ? [{ price: 'asc' }, { id: 'asc' }]
        : sort === '-price'
          ? [{ price: 'desc' }, { id: 'desc' }]
          : sort === 'rating'
            ? [{ rating: 'desc' }, { id: 'desc' }]
            : sort === '-createdAt'
              ? [{ createdAt: 'desc' }, { id: 'desc' }]
              : [{ id: 'asc' }];

    const limit = parseLimit(req.query.limit, 12);
    const cursor = parsePositiveInt(req.query.cursor, 'cursor');

    const rows = await prisma.product.findMany({
      where,
      orderBy,
      take: limit + 1,
      ...(cursor !== undefined
        ? { cursor: { id: cursor }, skip: 1 }
        : {}),
    });

    const hasMore = rows.length > limit;
    const data = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? data[data.length - 1].id : null;
    res.json({ data, nextCursor });
  })
);

// --- GET /api/v1/products/:id/reviews : include + select sur le nom de l'auteur ---
app.get(
  '/api/v1/products/:id/reviews',
  asyncHandler(async (req, res) => {
    const productId = parsePositiveInt(req.params.id, 'id');
    if (productId === undefined) {
      throw new HttpError(400, 'Identifiant invalide.');
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!product) {
      throw new HttpError(404, 'Produit introuvable.');
    }

    const limit = parseLimit(req.query.limit, 10);
    const cursor = parsePositiveInt(req.query.cursor, 'cursor');

    // include charge l'utilisateur en une requête, select limite au nom (jamais le mot de passe).
    const rows = await prisma.review.findMany({
      where: { productId },
      orderBy: { id: 'desc' },
      take: limit + 1,
      ...(cursor !== undefined ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: { user: { select: { name: true } } },
    });

    const hasMore = rows.length > limit;
    const data = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? data[data.length - 1].id : null;
    res.json({ data, nextCursor });
  })
);

// --- Statistiques : version groupBy + findMany ---
async function topCustomersGroupBy(limit: number, minTotal: number) {
  const grouped = await prisma.order.groupBy({
    by: ['userId'],
    where: { status: { in: ['PAID', 'SHIPPED'] as OrderStatus[] } },
    _sum: { total: true },
    _count: { _all: true },
  });

  const filtered = grouped.filter((row) => Number(row._sum.total ?? 0) > minTotal);
  const sorted = filtered
    .map((row) => ({
      userId: row.userId,
      totalSpent: Math.round(Number(row._sum.total ?? 0) * 100) / 100,
      ordersCount: row._count._all,
    }))
    .sort(
      (a, b) =>
        b.totalSpent - a.totalSpent ||
        b.ordersCount - a.ordersCount ||
        a.userId - b.userId
    )
    .slice(0, limit);

  const users = await prisma.user.findMany({
    where: { id: { in: sorted.map((row) => row.userId) } },
    select: { id: true, name: true, email: true },
  });
  const usersById = new Map(users.map((user) => [user.id, user]));

  return sorted.map((row) => ({
    userId: row.userId,
    name: usersById.get(row.userId)?.name ?? null,
    email: usersById.get(row.userId)?.email ?? null,
    totalSpent: row.totalSpent,
    ordersCount: row.ordersCount,
  }));
}

// --- Statistiques : version SQL brute paramétrée ($queryRaw, JOIN / GROUP BY / HAVING) ---
async function topCustomersRaw(limit: number, minTotal: number) {
  const rows = await prisma.$queryRaw<
    Array<{
      userId: number;
      name: string;
      email: string;
      totalSpent: number;
      ordersCount: bigint | number;
    }>
  >`
    SELECT
      u.id AS "userId",
      u.name AS "name",
      u.email AS "email",
      SUM(o.total)::double precision AS "totalSpent",
      COUNT(o.id) AS "ordersCount"
    FROM "Order" o
    JOIN "User" u ON u.id = o."userId"
    WHERE o.status IN ('PAID', 'SHIPPED')
    GROUP BY u.id, u.name, u.email
    HAVING SUM(o.total) > ${minTotal}
    ORDER BY "totalSpent" DESC, "ordersCount" DESC, u.id ASC
    LIMIT ${limit}
  `;

  // COUNT renvoie un bigint en PostgreSQL : conversion explicite pour JSON.
  return rows.map((row) => ({
    userId: Number(row.userId),
    name: row.name,
    email: row.email,
    totalSpent: Math.round(Number(row.totalSpent) * 100) / 100,
    ordersCount: Number(row.ordersCount),
  }));
}

function parseStatsParams(req: Request) {
  const limitRaw = paramString(req.query.limit, 'limit');
  let limit = 5;
  if (limitRaw !== undefined) {
    const parsed = parsePositiveInt(limitRaw, 'limit');
    if (parsed !== undefined) {
      limit = Math.min(20, parsed);
    }
  }
  const minTotal = parseNumber(req.query.minTotal, 'minTotal') ?? 0;
  return { limit, minTotal };
}

app.get(
  '/api/v1/stats/top-customers',
  asyncHandler(async (req, res) => {
    const { limit, minTotal } = parseStatsParams(req);
    res.json({ data: await topCustomersGroupBy(limit, minTotal) });
  })
);

app.get(
  '/api/v1/stats/top-customers/raw',
  asyncHandler(async (req, res) => {
    const { limit, minTotal } = parseStatsParams(req);
    res.json({ data: await topCustomersRaw(limit, minTotal) });
  })
);

// --- POST /api/v1/orders : transaction Prisma, stock jamais négatif ---
interface OrderItemInput {
  productId: number;
  quantity: number;
}

app.post(
  '/api/v1/orders',
  asyncHandler(async (req, res) => {
    const body = req.body as { userId?: unknown; items?: unknown };
    const userId = body.userId;
    if (typeof userId !== 'number' || !Number.isInteger(userId) || userId < 1) {
      throw new HttpError(400, 'userId doit être un entier positif.');
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      throw new HttpError(400, 'La commande doit contenir au moins un article.');
    }

    const quantities = new Map<number, number>();
    for (const rawItem of body.items) {
      const item = rawItem as Partial<OrderItemInput>;
      if (
        !item ||
        typeof item.productId !== 'number' ||
        !Number.isInteger(item.productId) ||
        item.productId < 1 ||
        typeof item.quantity !== 'number' ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        throw new HttpError(400, 'Chaque article doit avoir productId et quantity entiers positifs.');
      }
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) {
      throw new HttpError(404, 'Utilisateur introuvable.');
    }

    const order = await prisma.$transaction(async (tx) => {
      const lines = [];
      for (const [productId, quantity] of quantities) {
        // Décrément conditionnel atomique : le stock ne peut jamais devenir négatif.
        const updated = await tx.product.updateMany({
          where: { id: productId, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (updated.count !== 1) {
          const current = await tx.product.findUnique({
            where: { id: productId },
            select: { title: true },
          });
          if (!current) {
            throw new HttpError(404, 'Produit introuvable.');
          }
          throw new HttpError(400, `Stock insuffisant pour ${current.title}.`);
        }
        const product = await tx.product.findUnique({
          where: { id: productId },
          select: { title: true, price: true },
        });
        if (!product) {
          throw new HttpError(404, 'Produit introuvable.');
        }
        lines.push({
          productId,
          title: product.title,
          unitPrice: product.price,
          quantity,
        });
      }

      const total =
        Math.round(lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0) * 100) /
        100;
      return tx.order.create({
        data: { userId, total, items: { create: lines } },
        include: { items: true },
      });
    });

    res.status(201).json({ data: order });
  })
);

// --- 404 et gestion centralisée des erreurs ---
app.use((_req, res) => {
  res.status(404).json({ message: 'Route introuvable.' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ message: 'Corps JSON invalide.' });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    res.status(404).json({ message: 'Ressource introuvable.' });
    return;
  }
  if (process.env.NODE_ENV !== 'test') {
    console.error(err);
  }
  res.status(500).json({ message: 'Erreur serveur.' });
});

async function start() {
  await prisma.$connect();
  app.listen(PORT, () => {
    console.log(`API SQL démarrée sur http://localhost:${PORT}`);
  });
}

start().catch(async (error) => {
  console.error('Impossible de démarrer l’API SQL :', error);
  await prisma.$disconnect().catch(() => {});
  process.exit(1);
});
