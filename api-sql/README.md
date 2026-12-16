# API SQL comparative — PostgreSQL + Prisma 7

Version SQL du catalogue, à but comparatif (exercice 29). Elle écoute sur `http://localhost:3001` et utilise le préfixe `/api/v1`.

## Prérequis

- PostgreSQL démarré via `docker compose up -d` à la racine (service `postgres`, conteneur `catalogue-postgres`, base `catalogue_sql`) ;
- `api-sql/.env` créé depuis `api-sql/.env.example` avec la vraie `DATABASE_URL`.

## Installation et lancement

```bash
# depuis un chemin sans caractère & si nécessaire (les scripts npm passent par des chemins node explicites)
npm install
npm run generate
npm run migrate
npm run seed
npm run start   # http://localhost:3001/api/v1/health
```

Prisma est **épinglé en version 7** (`prisma@7.10.1`, `@prisma/client@7.10.1`, `@prisma/adapter-pg@7.10.1`). L'URL de la base est lue dans `api-sql/.env` et déclarée dans `prisma.config.ts` (Prisma 7 n'accepte plus `url = env(...)` dans `schema.prisma`). Le client est généré dans `src/generated/prisma` (ignoré par Git) et instancié avec l'adaptateur `PrismaPg` et `log: ['query']` dans `src/lib/prisma.ts`.

## Modèle

`User`, `Product`, `Order`, `OrderItem`, `Review`, `Favorite` :

- `Review` : `@@unique([userId, productId])` et index `[productId, id]` ; suppressions en cascade depuis `User` et `Product` ;
- `Favorite` : table de jonction N-N à clé primaire composite `@@id([userId, productId])` ;
- `Order` : `onDelete: Cascade` depuis `User` ; `OrderItem` conserve `title` et `unitPrice`, `product` en `Restrict` ;
- `Product` : index composite `[category, price]`, comparable à l'index MongoDB.

La migration initiale est versionnée dans `prisma/migrations/`.

## Routes

| Méthode | URL | Description |
|---|---|---|
| GET | `/api/v1/health` | `{ "status": "OK" }` |
| GET | `/api/v1/products` | Liste paginée par curseur (`cursor`, `skip: 1`, `take: limit + 1`), filtres `category`, `minPrice`, `maxPrice`, `inStock`, `q`, tri `sort` |
| GET | `/api/v1/products/:id/reviews` | Avis d'un produit avec `include: { user: { select: { name: true } } }` |
| GET | `/api/v1/stats/top-customers` | Top clients via `groupBy` + `findMany` |
| GET | `/api/v1/stats/top-customers/raw` | Même résultat via `$queryRaw` paramétré (JOIN, GROUP BY, HAVING) |
| POST | `/api/v1/orders` | Commande transactionnelle (`prisma.$transaction`), stock jamais négatif, total recalculé côté serveur |

## Mesures

```bash
npm run benchmark   # base séparée catalogue_sql_bench, 50 000 produits, 7 exécutions, médiane
```

Le benchmark crée la base `catalogue_sql_bench` si besoin (migration appliquée avec `DATABASE_URL` pointant sur cette base) et compare la même requête que le benchmark MongoDB. Les sorties de référence sont dans `../docs/mesures/api-sql-benchmark.txt`, `../docs/mesures/api-sql-smoke.txt` et `../docs/mesures/api-sql-npm-ls.txt`.
