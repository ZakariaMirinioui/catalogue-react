# Plan de travail — Partie 3

Source de vérité : `docs/partie3.pdf` (7 pages) et `docs/partie2.pdf` (6 pages), texte extrait dans `docs/partie3.txt` et `docs/partie2.txt`. Ce plan reprend **chaque sous-tâche numérotée**, chaque règle imposée, chaque code HTTP et chaque livrable. Une case n'est cochée que si la preuve correspondante existe dans `docs/mesures/` ou dans un test vert.

## Constat de départ (audité)

- Le dépôt ne contient que le front React de la Partie 1 (DummyJSON + authentification simulée). L'API de la Partie 2 est absente : elle doit être construite dans `api/` pour que la Partie 3 ait une base.
- Le front devra ensuite être branché sur cette API (exigences de la Partie 2, ex. 18), puis enrichi (Partie 3, ex. 30).
- MongoDB sera lancé par Docker en replica set `rs0` avec authentification et keyFile généré dans le conteneur. PostgreSQL sera ajouté au même `docker-compose.yml` pour l'ex. 29.

## Règles permanentes

- [ ] Respecter l'arborescence imposée : `api/tests/{reviews,favorites,stats,security,transactions}.test.js`, `api/src/{models,controllers,routes,middlewares,scripts}`, `api-sql/{prisma,src}`.
- [ ] API principale : `http://localhost:3000`, préfixe `/api/v1`. Version SQL : `http://localhost:3001`.
- [ ] Un seul avis par couple (produit, utilisateur), garanti par l'index unique composé, jamais par un simple test applicatif.
- [ ] `rating` et `ratingCount` recalculés par agrégation après chaque création/suppression d'avis.
- [ ] Aucune requête N+1 : `populate()` ou `$lookup`, avec projection des champs.
- [ ] Création de commande transactionnelle : stock décrémenté et commande enregistrée ensemble, ou pas du tout.
- [ ] Toute clé commençant par `$` ou contenant un point est rejetée en 400, récursivement, dans `req.body` et `req.query`.
- [ ] Le hash du mot de passe n'apparaît jamais dans une réponse, y compris via `$lookup`.
- [ ] `/stats/*` : `auth` puis `authorize('admin')`.
- [ ] MongoDB avec utilisateur dédié à droits limités ; secrets dans `.env` (jamais dans Git).
- [ ] Codes : 200/201/204 succès ; 400 identifiant/curseur invalide, note hors bornes, opérateur interdit ; 401 jeton absent/invalide/expiré ; 403 avis d'autrui ou stats avec compte user ; 404 produit/avis inexistant ; 409 avis déjà publié ; 500 générique.
- [ ] Commentaires, messages d'interface, README et rapport en français. Aucune mesure inventée.

## Partie 2 — socle indispensable (à construire, puis à tester)

### API et configuration
- [ ] `api/package.json`, `server.js`, `app.js`, `.env`, `.env.example`, `.gitignore` (`.env`, `node_modules`).
- [ ] `config/db.js` : connexion asynchrone, arrêt du processus si la base est inaccessible ; `server.js` n'écoute qu'après connexion.
- [ ] `GET /api/v1/health` → `{ "status": "OK" }`.
- [ ] Middlewares dans l'ordre : `cors`, `express.json({ limit })`, `sanitize`, routes, `notFound`, `errorHandler`.
- [ ] `cors` limité à `CLIENT_URL`, méthodes et en-têtes `Content-Type`/`Authorization` ; `helmet` ; rate limit sur `/auth/login`.
- [ ] Gestion centralisée : 400 validation, 401 jeton, 403 rôle, 404 route/ressource, 409 email, 500 générique sans trace.

### Modèles Partie 2
- [ ] `User` : nom, email unique, password `select:false`, role `user|admin`, timestamps.
- [ ] `Product` : title, description, category, price ≥ 0, stock ≥ 0, rating, thumbnail, timestamps.
- [ ] `Order` : user, items (produit, titre, prix unitaire, quantité), total, status `pending|paid|shipped`, timestamps.

### Authentification et RBAC
- [ ] `POST /auth/register` : 201, 400 validation, 409 email existant, bcrypt, rôle user par défaut.
- [ ] `POST /auth/login` : 200 avec jeton JWT `{ id, role }`, expiration 1 h, message identique email inconnu / mauvais mot de passe, 401.
- [ ] `GET /auth/me` protégée.
- [ ] `auth.js` (Bearer, `jwt.verify`, `req.user`) et `authorize(...roles)` (403).
- [ ] `POST/PUT/DELETE /products` : `auth` + `authorize('admin')` ; `GET /users` admin.

### Produits et commandes
- [ ] CRUD produits, `GET /products/categories`, pagination `page`/`limit` (max 50), `category`, `q`, `sort` (`price`, `-price`, `rating`), réponse `{ data, page, total, pages }`.
- [ ] `GET /products/:id` → 200/404 ; création 201 ; middleware d'identifiant invalide → 400.
- [ ] `POST /orders` : le client envoie `{ productId, quantity }` ; prix relu en base et recalculé côté serveur ; stock vérifié et décrémenté ; 201.
- [ ] `GET /orders` : ses commandes, toutes pour un admin ; `GET /orders/:id` : 403 si pas propriétaire et pas admin, 404 si absente.
- [ ] Seed Partie 2 : ~30 produits DummyJSON + compte admin.

### Tests Partie 2 (≥ 10)
- [ ] `GET /products` 200 + pagination + filtre ; `GET /products/:id` 200/404.
- [ ] `POST /auth/register` 201/400/409 ; `POST /auth/login` 200/401.
- [ ] `POST /products` 401 sans jeton, 403 avec user, 201 avec admin.
- [ ] `POST /orders` succès et stock insuffisant.
- [ ] Base de test distincte (`catalogue_test`), jamais la base de développement.

## Exercice 20 — Choix de la base de données

- [ ] Tableau comparatif MongoDB / PostgreSQL pour catalogue, commandes, avis : forme des données, relations, schéma, transactions, volumétrie.
- [ ] Identifier les opérations ACID (création de commande, décrémentation du stock) et expliquer la garantie dans chaque base.
- [ ] Conclusion ≤ 10 lignes : MongoDB reste-t-il le bon choix ? Ce paragraphe ouvre le rapport final.
- Vérification : texte relu contre les 3 critères ; repris dans `docs/RAPPORT.md` (max 3 pages).

## Exercice 21 — Relations et modélisation

- [ ] Modèle `Review` : `product` et `user` références obligatoires, `rating` entier 1–5, `comment` ≤ 500, timestamps, index unique `{ product: 1, user: 1 }`.
- [ ] `User.favorites` : tableau de références vers `Product` ; `Product.ratingCount` défaut 0.
- [ ] Pour User–Order, Order–Product, Product–Review, User–Product : indiquer imbriqué ou référencé et justifier (lu avec le parent ? partagé ? taille illimitée ?).
- [ ] Étendre `seed.js` : ~50 utilisateurs, 300 avis, 200 commandes sur 12 mois, dates aléatoires ; hash bcrypt calculé une fois et réutilisé ; admin fonctionnel.
- [ ] `Review.init()` avant insertion, puis `getIndexes()` (mongosh ou sortie de script).
- [ ] Paires (produit, utilisateur) uniques ; avis triés par `createdAt` croissant **avant** insertion pour que l'ordre `_id` suive les dates ; `createdAt`/`updatedAt` manuels avec timestamps désactivés.
- [ ] Après seed : recalcul de `rating` et `ratingCount` par agrégation.
- Vérification : seed lancé deux fois depuis un état propre, comptes de documents affichés, `getIndexes()` sauvegardé.

## Exercice 22 — API des avis et des favoris

- [ ] `reviewController.js` : créer, lister, supprimer ; erreur 11000 → 409.
- [ ] Recalcul `rating`/`ratingCount` par `Review.aggregate()` ($match, $group, $avg, $sum) après création/suppression ; cast `ObjectId` explicite ; produit sans avis → 0.
- [ ] 403 si l'avis n'appartient pas à l'utilisateur (sauf admin).
- [ ] `favoriteController.js` : `$addToSet` (aucun doublon), `$pull`, `populate('favorites', 'title price thumbnail')`.
- [ ] Routeurs + validation express-validator (note entière 1–5, commentaire ≤ 500) + middleware d'identifiant invalide de la Partie 2.
- [ ] Routes exactes : `GET/POST /api/v1/products/:id/reviews`, `DELETE /api/v1/reviews/:id`, `GET/POST/DELETE /api/v1/users/me/favorites[/:productId]`.
- [ ] `GET /users/me/favorites` non capturé par une route `/:id` ou admin.
- Vérification : `tests/reviews.test.js` + `tests/favorites.test.js`, puis `curl` succès et erreurs (201, 400, 401, 403, 404, 409).

## Exercice 23 — Requêtes avancées et pagination par curseur

- [ ] `GET /products` : `minPrice`/`maxPrice` (`$gte`/`$lte`), `inStock=true` (`$gt: 0`), filtre construit dynamiquement, combiné à `page`, `limit`, `category`, `q`, `sort`.
- [ ] `q` : échapper les caractères regex ; recherche par préfixe `^` et explication (index) dans le rapport.
- [ ] `select()` + `lean()` sur la liste.
- [ ] Pagination des avis : tri `_id: -1`, filtre `{ _id: { $lt: cursor } }`, lecture `limit + 1`, `nextCursor` nul en fin, curseur invalide → 400 ; `limit` défaut 10, max 50.
- [ ] Explication curseur vs `skip` dans le rapport.
- Vérification : tests dédiés + `curl` ; `explain()` de l'index `{ product: 1, _id: -1 }` (ex. 24).

## Exercice 24 — Index et performance

- [ ] `scripts/benchmark.js` : base `catalogue_bench`, 50 000 produits aléatoires par lots `insertMany()`.
- [ ] Mesure `explain('executionStats')` de « catégorie donnée, prix entre 100 et 800, tri par prix » **sans index** : stage, `totalDocsExamined`, `nReturned`, `executionTimeMillis`.
- [ ] Index `{ category: 1, price: 1 }`, même mesure, tableau avant/après (COLLSCAN → IXSCAN).
- [ ] Index `{ product: 1, _id: -1 }` sur Review, vérifier son utilisation par `explain()`.
- [ ] Commenter le coût des index (écritures, espace disque) et les champs qui en méritent ou non.
- Vérification : sorties brutes avant/après dans `docs/mesures/`, tableau au rapport.

## Exercice 25 — Problème N+1

- [ ] Version naïve temporaire de « Mes commandes » : `find()` des commandes puis une requête par produit dans une boucle.
- [ ] `mongoose.set('debug', true)` et comptage des requêtes pour exactement 20 commandes.
- [ ] Correction par `populate()` (champs limités) ou `$lookup`, puis nouveau comptage.
- [ ] Consigner les deux chiffres, supprimer le code naïf, remettre `debug` à false.
- Vérification : les deux logs dans `docs/mesures/` ; tableau au rapport.

## Exercice 26 — Agrégation : tableau de bord

- [ ] `statsController.js` + `statsRoutes.js`, protégés par `auth` puis `authorize('admin')`.
- [ ] `top-customers` : `$match` (paid/shipped), `$group` par utilisateur (somme, nombre), `$sort`, `$limit 5`, `$lookup`, `$unwind`, `$project` ; **exclure password** explicitement.
- [ ] `sales-by-category` : `$unwind` des items, `$lookup` produits, `$group` par catégorie, `$multiply(prix unitaire, quantité)`, `$sort`.
- [ ] `monthly-revenue` : `$group` avec `$dateToString` `%Y-%m`, somme et nombre de commandes ; `year` optionnel validé appliqué dans `$match`.
- [ ] `$match` en premier et justification ; une statistique aussi en `find()` + `reduce()` (script), totaux identiques ; expliquer pourquoi le pipeline est préférable.
- Vérification : `tests/stats.test.js`, au plus 5 clients, aucun password, sorties sauvegardées.

## Exercice 27 — Transactions et ACID

- [ ] MongoDB en replica set (`rs.initiate()` avec `localhost:27017`), vérifié par `rs.status()`.
- [ ] Refactorer `POST /orders` avec `session.withTransaction()` : `findOneAndUpdate({ _id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } }, { session })` ; `null` → erreur de stock ; `Order.create([...], { session })` ; total recalculé côté serveur ; `endSession()` en `finally` ; aucun `Promise.all` dans la transaction.
- [ ] Test : deux produits dont le second en rupture → aucune commande créée et stock du premier inchangé.
- [ ] Expliquer ACID en 5 lignes à partir de cet exemple.
- Vérification : `tests/transactions.test.js` vert sur le replica set.

## Exercice 28 — Sécurité

- [ ] Branche `demo/nosql-injection` : envoyer `{ "email": { "$ne": null }, "password": "x" }` à `POST /auth/login`, constater le changement de sens, consigner l'observation, revenir sur la branche principale, **ne jamais merger**.
- [ ] `middlewares/sanitize.js` : rejet 400 récursif des clés `$`/point dans `req.body` et `req.query`, placé après `express.json` et avant les routes.
- [ ] Test de charge malveillante → 400.
- [ ] Mesurer bcrypt 10/12/14 tours (`console.time`), choisir, justifier, appliquer aux nouveaux comptes.
- [ ] Utilisateur MongoDB `readWrite` sur la base app uniquement ; vérifier qu'il ne peut pas lire une autre base ; mettre à jour `MONGO_URI`.
- [ ] README : `mongodump`/`mongorestore`, TLS, rotation des secrets (JWT_SECRET, mot de passe base).
- Vérification : `tests/security.test.js` vert, mesures et commandes dans `docs/mesures/`.

## Exercice 29 — PostgreSQL / Prisma

- [ ] `api-sql/`, port 3001, PostgreSQL Docker, `DATABASE_URL` dans `.env`, configurée via `prisma.config.ts`.
- [ ] **Prisma 7 épinglé** (`prisma@7`, `@prisma/client@7`, `@prisma/adapter-pg@7`), `pg`, `dotenv` ; vérifier `npm ls` ; jamais la doc Prisma 8.
- [ ] TypeScript ESM avec `tsx`, generator avec sortie explicite, adapter `PrismaPg`.
- [ ] `schema.prisma` : `User`, `Product`, `Order`, `OrderItem`, `Review`, `Favorite` (clé composite), `@@unique([userId, productId])` sur Review, `onDelete: Cascade` pertinent.
- [ ] `prisma migrate dev`, puis seed depuis DummyJSON (users, reviews, orders).
- [ ] Trois routes : liste produits (`where`, `orderBy`, `take`, curseur `cursor` + `skip: 1`), avis d'un produit (`include` + `select` sur le nom), top clients en deux versions (`groupBy` + `findMany`, puis `$queryRaw` paramétré JOIN/GROUP BY/HAVING) aux résultats identiques ; jamais `$queryRawUnsafe` ; gérer BigInt/Decimal en JSON.
- [ ] `log: ['query']` pour prouver l'absence de N+1 ; commande avec `prisma.$transaction`, stock jamais négatif.
- [ ] Tableau Mongoose/Prisma : modèle, relations, requête agrégée, migrations, temps mesuré sur 50 000 lignes (même requête, index comparables, plusieurs runs, médiane, base bench séparée).
- Vérification : chaque route au `curl`, sorties sauvegardées, `npm ls` archivé.

## Exercice 30 — Intégration React

- [ ] Fiche produit : note moyenne, `ratingCount`, liste des avis (auteur, note, date, commentaire), bouton « Charger plus » basé sur `nextCursor`.
- [ ] Formulaire d'avis (1–5 + commentaire) pour un utilisateur connecté ; message 409 exact « Vous avez déjà noté ce produit » ; 401 → `/login`.
- [ ] Bouton cœur sur les cartes et la fiche produit ; page protégée `/favoris`.
- [ ] Filtres prix min, prix max, « en stock », combinés à la pagination et à la recherche ; retour page 1 à chaque changement de filtre.
- [ ] `/admin/stats` réservée aux admins : trois tableaux/graphiques simples (top clients, CA par catégorie, CA mensuel) via `services/api.js`.
- [ ] Mettre à jour les tests Vitest : affichage/envoi d'un avis, ajout/retrait d'un favori, accès refusé à `/admin/stats` pour un compte user.
- [ ] Brancher tout le front sur l'API réelle (fin de l'ex. 18 de la Partie 2) : `VITE_API_URL`, jeton automatique, `/auth/me`, `/register`, `/commandes`, admin CRUD, 400/401/403.
- [ ] Aucune nouvelle librairie UI ; états chargement/erreur/vide.
- Vérification : `npm test`, `npm run build`, serveurs démarrés, parcours navigateur ou checklist manuelle honnête.

## Exercice 31 — Tests de l'API

- [ ] Base de test distincte de la Partie 2 ; **au moins 12 tests** Jest/Supertest couvrant : `POST /products/:id/reviews` 201/400 (note 6)/401/409 ; `DELETE /reviews/:id` 403 autre user et 204 propriétaire ; recalcul rating/ratingCount ; favoris ajout sans doublon et retrait ; `GET /products/:id/reviews` curseur et `nextCursor` nul en fin ; `GET /stats/*` 403 user, 200 admin, ≤ 5 clients, aucun password ; injection NoSQL 400 ; annulation de la transaction de commande.
- [ ] `jest --coverage`, commenter les fichiers non couverts.
- Vérification : chaque bullet coché par un test nommé ; rapport de couverture archivé.

## Livrables

- [ ] Dépôts Git `api`, `api-sql`, front à jour ; README d'installation, replica set, PostgreSQL, peuplement, tests.
- [ ] `.env.example` des trois projets (jamais les vrais secrets).
- [ ] Collection Postman/Insomnia exportée (avis, favoris, statistiques).
- [ ] Rapport de couverture.
- [ ] Rapport final 3 pages max : choix de la base (ex. 20), index avant/après et N+1, injections/secrets, comparaison Mongoose/Prisma.

## Barème (20 points + 2 bonus)

| Critère | Points | Preuve attendue |
|---|---:|---|
| Modélisation et relations (Review, favoris, imbriqué/référencé) | 2 | modèles + justification écrite |
| API avis et favoris | 2 | tests + curl |
| Requêtes avancées et curseur | 2 | tests + explications |
| Index, performances, N+1 | 2 | mesures avant/après + logs |
| Agrégation (3 routes stats) | 3 | tests + sorties |
| Transactions ACID | 2 | test d'annulation |
| Sécurité | 2 | sanitize, bcrypt, moindre privilège |
| Version SQL Prisma + comparaison | 2 | api-sql + tableau |
| Tests Jest/Supertest | 1 | ≥ 12 tests + couverture |
| Intégration front | 2 | tests Vitest + build |
| Bonus | +2 | recherche plein texte, Sequelize, soft delete, compose complet, cache, sauvegarde |

## Ordre d'exécution

1. Socle API Partie 2 + tests + seed minimal.
2. Infrastructure Docker (replica set, auth, utilisateurs) et vérification.
3. Ex. 20 (document) et ex. 21 (modèles, seed complet).
4. Ex. 22–23 (avis, favoris, curseur, filtres) + tests.
5. Ex. 24–26 (benchmark, N+1, stats) + mesures.
6. Ex. 27–28 (transactions, sécurité) + tests.
7. Ex. 29 (api-sql Prisma 7).
8. Ex. 30 (front) + tests Vitest.
9. Ex. 31 (≥ 12 tests, couverture, rapport, livrables).
10. Audit final depuis un état propre.
