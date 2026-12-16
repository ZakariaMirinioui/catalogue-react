# Rapport final — Catalogue produits (Parties 2 et 3)

Toutes les mesures citées proviennent de commandes réellement exécutées et archivées dans `docs/mesures/`.

## Conclusion de l'exercice 20 — Choix de la base

MongoDB reste le bon choix pour ce catalogue : les produits, catégories et avis forment des documents naturellement liés, lus ensemble et de taille bornée, tandis que PostgreSQL excellerait pour un schéma fortement relationnel et des contraintes inter-tables nombreuses. Les opérations réellement critiques (création de commande et décrément de stock) sont ACID dans les deux bases : MongoDB les garantit depuis la version 4 par des transactions multi-documents sur replica set (`withTransaction`), PostgreSQL par ses transactions natives. Le schéma flexible de MongoDB accélère l'évolution du catalogue ; PostgreSQL apporte des migrations typées et des jointures SQL, au prix d'un mappage objet-relationnel. Le prototype Prisma (ex. 29) montre que les deux approches tiennent la charge sur 50 000 produits, avec des performances comparables. MongoDB est donc conservé pour l'API principale, Prisma restant la comparaison documentée.

## Ex. 21 — Relations et modélisation

| Relation | Choix | Justification |
|---|---|---|
| User–Order | Référencé (`Order.user`) | Les commandes sont nombreuses et consultées séparément de l'utilisateur ; un document utilisateur grossirait sans limite. |
| Order–Product | Imbriqué (`items` avec `product`, `title`, `unitPrice`, `quantity`) | Le titre et le prix sont figés au moment de la commande ; les lignes sont toujours lues avec leur commande et de taille bornée. |
| Product–Review | Référencé (`Review.product`, `Review.user`) | Les avis sont volumineux (300 dans le seed), paginés et interrogés par produit ; les imbriquer dépasserait la limite de 16 Mo et compliquerait le tri par curseur. |
| User–Product (favoris) | Référencé (`User.favorites: [ObjectId]`) | Liste courte, propre à chaque utilisateur, mise à jour atomiquement avec `$addToSet`/`$pull`. |

Un seul avis par couple (produit, utilisateur) est garanti par l'index unique composé `{ product: 1, user: 1 }` (vérifié par `Review.getIndexes()` après `Review.init()`), et non par un test applicatif. `rating` et `ratingCount` sont recalculés par agrégation après chaque création/suppression. Le seed crée 50 utilisateurs, 30 produits, 300 avis et 200 commandes sur 12 mois ; les avis sont triés par `createdAt` avant insertion pour que l'ordre `_id` suive les dates.

## Ex. 23 — Requêtes avancées, recherche et curseur

`GET /api/v1/products` combine dynamiquement `minPrice`/`maxPrice` (`$gte`/`$lte`), `inStock=true` (`$gt: 0`), `category`, `q`, `page`, `limit` et `sort`, avec `select()` + `lean()`. La recherche `q` est échappée puis compilée en préfixe `^q` insensible à la casse : ce préfixe peut utiliser un index B-tree, contrairement à une expression « contient » `.*q.*` qui impose un parcours complet. Les avis sont paginés par curseur : tri `_id: -1`, filtre `{ _id: { $lt: cursor } }`, lecture de `limit + 1`, `nextCursor` nul en fin de liste, curseur invalide → 400. Le curseur évite le `skip` qui parcourt et jette les documents précédents (coût linéaire en profondeur) et reste stable si des avis sont insérés entre deux pages.

## Ex. 24 — Index et performances (50 000 produits, `catalogue_bench`)

Requête « catégorie `electronics`, prix entre 100 et 800, tri par prix » (`explain('executionStats')`, `docs/mesures/benchmark-run1.txt`) :

| | Plan | Docs examinés | Clés examinées | Retournés | Temps `explain` | Médiane 7 runs |
|---|---|---:|---:|---:|---:|---:|
| Sans index | `SORT` + `COLLSCAN` | 50 000 | 0 | 1 749 | 73 ms | 61,18 ms |
| Index `{ category: 1, price: 1 }` | `FETCH` + `IXSCAN` | 1 749 | 1 749 | 1 749 | 8 ms | 26,42 ms |

L'index supprime le tri en mémoire et ne lit que les 1 749 documents utiles au lieu des 50 000. Pour les avis, l'index `{ product: 1, _id: -1 }` donne un `IXSCAN` + `LIMIT` avec 10 clés et 10 documents examinés pour 10 résultats en 1 ms. Coût des index : chaque index ralentit les écritures et consomme de l'espace disque ; seuls les champs filtrés/triés fréquemment en valent la peine (catégorie + prix pour les produits, produit + date pour les avis, utilisateur + date et statut pour les commandes). Un index sur `description` ou `thumbnail` serait inutile ici.

## Ex. 25 — Problème N+1 (`docs/mesures/n-plus-one.txt`)

Version naïve « Mes commandes » : `orders.find()` puis une requête `products.findOne()` par ligne produit → **42 requêtes** pour 20 commandes. Version corrigée par `populate('items.product', 'title price')` (champs limités) → **2 requêtes** (commandes + un `$in` produits). Le code naïf a été supprimé et `debug` remis à `false`.

## Ex. 26 — Agrégation : tableau de bord

Les trois routes `/api/v1/stats/*` sont protégées par `auth` puis `authorize('admin')`. `$match` (statuts `paid`/`shipped`) est placé en premier dans chaque pipeline pour réduire les documents entrants avant `$group`/`$lookup` et permettre l'utilisation des index. `top-customers` exclut `password` par `$project`; `sales-by-category` déroule les items et multiplie prix unitaire × quantité ; `monthly-revenue` groupe par `$dateToString` `%Y-%m` (année optionnelle validée). La même statistique recalculée côté client par `find()` + `reduce()` transfère 160 commandes et donne exactement les mêmes totaux (5 premiers clients, `resultatsIdentiques: true`, `docs/mesures/stats-compare.txt`), mais le pipeline exécute le calcul dans la base sans transférer les documents.

## Ex. 27 — Transactions et ACID

`POST /api/v1/orders` utilise `session.withTransaction()` sur le replica set `rs0` : décrément du stock par `findOneAndUpdate({ _id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } }, { session })`, puis `Order.create([...], { session })`, `endSession()` en `finally`. En cinq lignes : **Atomicité** — la commande et tous les stocks changent ensemble ou pas du tout (test : second produit en rupture → aucune commande créée, stock du premier inchangé) ; **Cohérence** — le stock ne devient jamais négatif grâce au filtre `$gte`, et le total est recalculé côté serveur ; **Isolation** — les transactions concurrentes ne voient pas les écritures non validées ; **Durabilité** — une fois validée, la commande est persistée sur le disque (journal) et survit à un redémarrage.

## Ex. 28 — Sécurité

- **Injection NoSQL** : la branche `demo/nosql-injection` (non fusionnée) montre qu'avec `findOne(req.body)` l'envoi `{ "email": { "$ne": null }, "password": "x" }` renvoie un jeton admin (200) au lieu de 401 (`docs/mesures/injection-demo.txt`). Le middleware `sanitize.js`, placé après `express.json()` et avant les routes, rejette récursivement en 400 toute clé `$` ou contenant un point dans `body`, `query` et `params` ; les validations imposent des chaînes et `String()`.
- **bcrypt** : mesures (`docs/mesures/bcrypt-timing.txt`) : 10 tours 163,5 ms, 12 tours 815,4 ms, 14 tours 2,292 s. **10 tours** est retenu (conforme à l'exigence de la Partie 2, meilleur compromis latence/coût) et appliqué aux nouveaux comptes via `BCRYPT_ROUNDS=10` (les tests utilisent 4 tours uniquement pour leur vitesse).
- **Moindre privilège** : l'API se connecte avec `catalogue_app`, `readWrite` uniquement sur `catalogue` ; toute lecture de `catalogue_test` ou `catalogue_bench` est refusée (`Unauthorized`, `docs/mesures/least-privilege.txt`).
- **Secrets** : aucun `.env` n'est versionné (`.gitignore`), seuls les `.env.example` le sont ; `JWT_SECRET` et mots de passe sont locaux. Le README décrit sauvegarde/restauration, TLS et rotation des secrets (`JWT_SECRET`, mot de passe MongoDB avec `changeUserPassword`).

## Ex. 29 — Comparaison Mongoose / Prisma 7 (`api-sql/`, port 3001)

| Critère | Mongoose (MongoDB) | Prisma 7 (PostgreSQL) |
|---|---|---|
| Modèle | Schémas souples, documents imbriqués (`items`) | Tables normalisées (`User`, `Product`, `Order`, `OrderItem`, `Review`, `Favorite`) |
| Relations | Références + `populate`/`$lookup` | Clés étrangères, `include`/`select`, `onDelete: Cascade` |
| Agrégation | Pipeline `aggregate` | `groupBy` et `$queryRaw` paramétré (résultats identiques) |
| Évolutions | Index et validation applicative | Migrations SQL versionnées (`prisma migrate dev`) |
| Requêtes N+1 | 2 requêtes (`populate`) | 3 requêtes pour les avis (produit + page d'avis + `User WHERE id IN (...)`) |
| 50 000 produits, même requête | `COLLSCAN` 73 ms → `IXSCAN` 8 ms ; médiane client 26,42 ms | `Index Scan` `Product_category_price_idx` 8,232 ms ; médiane Prisma 22,94 ms |

Les deux versions implémentent les mêmes routes (liste produits avec curseur, avis d'un produit, top clients en deux versions `groupBy`/`$queryRaw` identiques, commande transactionnelle avec stock jamais négatif). Prisma 7.10.1 est épinglé (`docs/mesures/api-sql-npm-ls.txt`), le client est généré dans `src/generated/prisma`, et le journal `log: ['query']` prouve l'absence de N+1 (`docs/mesures/api-sql-queries.txt`).

## Ex. 30 et 31 — Front React et tests

Le front consomme l'API réelle via `src/services/api.js` (`VITE_API_URL`, jeton JWT automatique, normalisation `_id` → `id`, 401 → déconnexion, 400/403). Pages : catalogue filtrable (prix min/max, en stock, catégorie, recherche, tri, pagination avec retour page 1), fiche produit (note moyenne, `ratingCount`, avis « Charger plus », formulaire avec message 409 exact « Vous avez déjà noté ce produit », 401 → `/login`), favoris (cœur sur cartes et fiche, `/favoris` protégée), panier validé en commande (`/commandes`), inscription, CRUD admin (`/admin`) et statistiques (`/admin/stats`) réservées aux admins. Vitest : 18/18 (`docs/mesures/front-tests.txt`) ; build de production OK (`docs/mesures/front-build.txt`).

Côté API, **36 tests Jest/Supertest** (8 suites, base `catalogue_test`) couvrent les exigences (avis 201/400/401/409, suppression 403/204, recalcul des notes, favoris sans doublon, curseur, stats 403/200 sans `password`, injection 400, transactions annulées). Couverture (`docs/mesures/api-coverage.txt`) : **93,88 % des instructions, 81,66 % des branches, 93,79 % des lignes**. Zones non couvertes : branches d'erreur 500/404 de `errorHandler.js` (39 %), `notFound.js` (50 %), `db.js` (connexion impossible) et quelques branches défensives de contrôleurs, difficilement simulables ou non critiques.

## Conclusion

Les exercices 20 à 31 sont couverts et vérifiés par des tests et mesures reproductibles : API MongoDB transactionnelle et sécurisée, version PostgreSQL/Prisma 7 comparée sur les mêmes données, front React branché sur l'API, collection Postman et documentation d'exploitation (sauvegarde, TLS, rotation des secrets) dans le README.
