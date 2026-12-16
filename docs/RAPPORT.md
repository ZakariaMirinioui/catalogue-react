# Rapport final — Catalogue produits (Parties 2 et 3)

Toutes les mesures citées proviennent de commandes exécutées et archivées dans `docs/mesures/`.

## Exercice 20 — Choix de la base de données

**Conclusion (≤ 10 lignes).** MongoDB reste le bon choix pour l'API principale : catalogue, commandes et avis forment des documents liés, lus ensemble et de taille bornée, avec un schéma souple adapté à l'évolution du catalogue. Les opérations critiques (création de commande et décrément du stock) sont ACID dans les deux bases : MongoDB par transactions multi-documents sur replica set (`withTransaction`), PostgreSQL par transactions SQL natives. PostgreSQL apporte des migrations typées et des jointures, au prix d'un mappage ORM ; Prisma montre des performances comparables sur 50 000 produits. MongoDB est conservé, Prisma restant la comparaison documentée.

| Module / critère | MongoDB (Mongoose) | PostgreSQL (Prisma) |
|---|---|---|
| Catalogue | Documents `Product`, catégories dérivées, index `{ category: 1, price: 1 }` | Table `Product` typée, index `[category, price]`, migrations SQL |
| Commandes | `Order` avec `items[]` imbriqués (titre/prix figés), référence `user` | `Order`/`OrderItem`, clés étrangères, `onDelete` |
| Avis | `Review` référencé, index unique `{ product: 1, user: 1 }`, `$group` | `Review`, `@@unique([userId, productId])`, `GROUP BY` |
| Schéma | Souple, validation Mongoose, index en code | Déclaratif, `prisma migrate dev` versionné |
| Volumétrie (50 000) | `IXSCAN` 8 ms, médiane 26,42 ms | `Index Scan` 8,232 ms, médiane 22,94 ms |

Opérations ACID (création de commande, décrément du stock) : dans les deux bases, commande et stocks sont validés ensemble ou annulés ensemble (test `transactions.test.js`).

## Exercice 21 — Relations et modélisation

| Lien | Choix | Justification |
|---|---|---|
| User–Order | Référencé (`Order.user`) | Commandes nombreuses, consultées séparément, taille non bornée côté utilisateur. |
| Order–Product | Imbriqué (`items` : `product`, `title`, `unitPrice`, `quantity`) | Toujours lues avec leur commande ; titre et prix figés à l'achat ; taille bornée. |
| Product–Review | Référencé (`Review.product`, `Review.user`) | Volumineux (300 avis dans le seed), paginés et triés par curseur ; l'imbrication dépasserait 16 Mo. |
| User–Product | Référencé (`User.favorites: [ObjectId]`) | Liste courte par utilisateur, mise à jour atomique `$addToSet`/`$pull`. |

Unicité d'un avis par couple (produit, utilisateur) garantie par l'index unique composé (vérifié par `getIndexes()` après `Review.init()`). `rating` et `ratingCount` sont recalculés par `Review.aggregate()` après chaque création/suppression (0 si aucun avis). Le seed crée 50 utilisateurs, 30 produits, 300 avis et 200 commandes sur 12 mois ; le hash bcrypt est calculé une fois pour les comptes de démo et les avis sont triés par `createdAt` avant insertion pour que `_id` suive les dates.

## Exercice 23 — Requêtes avancées et pagination par curseur

`GET /products` construit dynamiquement le filtre (`minPrice`/`maxPrice` en `$gte`/`$lte`, `inStock=true` en `$gt: 0`, `category`, `q`, `page`, `limit`, `sort`) avec `select()` + `lean()`. `q` est échappé puis ancré en préfixe `^q` : un index B-tree peut utiliser ce préfixe, alors qu'une recherche « contient » `.*q.*` impose un parcours complet. Les avis utilisent le curseur : tri `_id: -1`, filtre `{ _id: { $lt: cursor } }`, lecture `limit + 1`, `nextCursor` nul en fin, curseur invalide → 400. Le curseur reste rapide en profondeur (reprise après le dernier `_id`) et stable sous insertion, contrairement à `skip()` qui parcourt et jette les documents précédents.

## Exercice 24 — Index (50 000 produits, `catalogue_bench`)

| | Plan | Docs examinés | Clés examinées | Retournés | `explain` | Médiane 7 runs |
|---|---|---:|---:|---:|---:|---:|
| Sans index | `SORT` + `COLLSCAN` | 50 000 | 0 | 1 749 | 73 ms | 61,18 ms |
| Index `{ category: 1, price: 1 }` | `FETCH` + `IXSCAN` | 1 749 | 1 749 | 1 749 | 8 ms | 26,42 ms |

L'index supprime le tri mémoire et ne lit que les documents utiles. Sur `Review`, l'index `{ product: 1, _id: -1 }` donne `LIMIT` + `IXSCAN` : 10 clés, 10 documents, 1 ms. Coût : écritures plus lentes et espace disque ; seuls les champs filtrés/triés fréquemment méritent un index (catégorie + prix des produits, produit + date des avis, utilisateur + date et statut des commandes). `description`, `thumbnail` ou les favoris n'en méritent pas.

## Exercice 25 — Problème N+1

Version naïve « Mes commandes » : `orders.find()` puis un `products.findOne()` par ligne → **42 requêtes** pour 20 commandes. Version corrigée avec `populate('items.product', 'title price')` → **2 requêtes** (commandes + un `$in` produits). Le code naïf a été supprimé et `debug` remis à `false` (`docs/mesures/n-plus-one.txt`).

## Exercice 26 — Agrégation : tableau de bord

Les routes `/stats/*` sont protégées par `auth` puis `authorize('admin')`. `$match` (`paid`/`shipped`) est placé en premier pour réduire les documents avant `$group`/`$lookup` et utiliser les index. `top-customers` exclut `password` dans `$project` ; `sales-by-category` déroule les items et multiplie prix unitaire × quantité ; `monthly-revenue` groupe par `$dateToString` `%Y-%m` (année optionnelle validée). La même statistique en `find()` + `reduce()` transfère 160 commandes et donne exactement les mêmes totaux (`resultatsIdentiques: true`), mais le pipeline calcule dans la base sans transférer les documents.

## Exercice 27 — Transactions et ACID

`POST /orders` exécute dans `session.withTransaction()` la décrémentation conditionnelle du stock (`findOneAndUpdate({ _id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } }, { session })`) puis `Order.create([...], { session })`, avec `endSession()` en `finally`. **Atomicité** : commande et stocks changent ensemble ou pas du tout (second produit en rupture → aucune commande, stock du premier inchangé). **Cohérence** : le filtre `$gte` interdit tout stock négatif et le total est recalculé côté serveur. **Isolation** : les transactions concurrentes ne voient pas les écritures non validées. **Durabilité** : une transaction validée est journalisée et survit à un redémarrage.

## Exercice 28 — Sécurité

- **Injection NoSQL** : la branche non fusionnée `demo/nosql-injection` montre que `findOne(req.body)` avec `{ "email": { "$ne": null }, "password": "x" }` renvoie un jeton admin (200) au lieu de 401 (`injection-demo.txt`). `sanitize.js`, placé après `express.json()` et avant les routes, rejette récursivement en 400 toute clé `$` ou contenant un point dans `body`, `query`, `params` ; les validations imposent `isString()` et les valeurs sensibles passent par `String()`.
- **bcrypt** : mesures `bcrypt-timing.txt` : 10 tours 163,5 ms, 12 tours 815,4 ms, 14 tours 2,292 s. **10 tours** retenu (exigence Partie 2, meilleur compromis), appliqué aux nouveaux comptes (`BCRYPT_ROUNDS=10`) ; les tests utilisent 4 tours pour leur vitesse.
- **Moindre privilège** : l'API se connecte avec `catalogue_app`, `readWrite` sur `catalogue` uniquement ; lecture refusée sur `catalogue_test` et `catalogue_bench` (`least-privilege.txt`).
- **Secrets** : aucun `.env` versionné (`.gitignore`), seuls les `.env.example` le sont. Le README documente sauvegarde/restauration (`mongodump`/`mongorestore`, `pg_dump`), TLS et rotation (`JWT_SECRET`, `changeUserPassword`).

## Exercice 29 — Comparaison Mongoose / Prisma 7 (`api-sql/`, port 3001)

| Critère | Mongoose (MongoDB) | Prisma 7 (PostgreSQL) |
|---|---|---|
| Déclaration | Schémas Mongoose, validation et index en code | `schema.prisma`, types générés, migration SQL versionnée |
| Relations | Références + `populate`/`$lookup` | Clés étrangères, `include`/`select`, `onDelete: Cascade` |
| Agrégation | Pipeline `aggregate` | `groupBy` + `findMany` et `$queryRaw` paramétré (JOIN/GROUP BY/HAVING), résultats identiques |
| N+1 | 2 requêtes (`populate`) | 3 requêtes pour les avis (produit, page d'avis, `User WHERE id IN (...)`, `log: ['query']`) |
| 50 000 produits | `COLLSCAN` 73 ms → `IXSCAN` 8 ms ; médiane 26,42 ms | `Index Scan` 8,232 ms ; médiane Prisma 22,94 ms |

Prisma 7.10.1 est épinglé (`api-sql-npm-ls.txt`), avec `@prisma/adapter-pg`, client généré dans `src/generated/prisma`, routes produits (curseur `cursor` + `skip: 1`), avis (`include` + `select` sur le nom) et commande `$transaction` (stock jamais négatif). Les mesures sont du même ordre, avec un léger avantage client à Prisma sur cette requête.

## Exercices 30 et 31 — Front, tests et couverture

Le front consomme l'API via `src/services/api.js` (`VITE_API_URL`, jeton JWT automatique, `_id` → `id`, 401 → déconnexion et redirection `/login`). Il couvre le catalogue filtrable (prix min/max, stock, catégorie, recherche, tri, pagination avec retour page 1), la fiche produit (note moyenne, `ratingCount`, avis « Charger plus » par `nextCursor`, formulaire avec message 409 exact « Vous avez déjà noté ce produit »), le cœur favori et `/favoris`, `/commandes`, `/register`, le CRUD `/admin` et `/admin/stats` réservé aux admins. Vitest : 19/19, build OK.

Côté API, **36 tests Jest/Supertest** (8 suites, base `catalogue_test`) couvrent avis 201/400/401/409, suppression 403/204, recalcul des notes, favoris sans doublon, curseur, stats 403/200 sans `password`, injection 400 et transactions annulées. Couverture (`api-coverage.txt`) : **93,88 % des instructions, 81,66 % des branches, 93,79 % des lignes**. Non couverts : branches d'erreur 500/404 de `errorHandler.js` (39 %), `notFound.js` (50 %), `db.js` (connexion impossible) et quelques branches défensives de contrôleurs, difficilement simulables.

## Conclusion

Les exercices 20 à 31 sont implémentés et vérifiés par des tests et des mesures reproductibles ; la collection Postman (`docs/collection-postman.json`) et le README complètent les livrables.
