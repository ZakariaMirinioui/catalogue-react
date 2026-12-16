# DECISIONS.md — Lectures et choix techniques

Format : décision → pourquoi → quand la réviser. Une entrée par décision datée.

## D1 — 2026-12-16 — PDFs reçus ; API Partie 2 absente, donc construite dans `api/`

- Les énoncés sont maintenant dans `docs/partie2.pdf` et `docs/partie3.pdf` (texte extrait dans les `.txt` voisins). Le plan a été recalé sur l'énoncé réel : l'ex. 21 est la modélisation + le seed, l'ex. 22 couvre avis **et** favoris, l'ex. 23 couvre les filtres et le curseur.
- Le dépôt ne contenait que le front. L'API de la Partie 2 n'existe nulle part dans les dossiers voisins : elle est donc construite dans `api/` conformément à `docs/partie2.pdf`, avant les exercices de la Partie 3.
- Le front sera branché sur cette API (exigences de la Partie 2, ex. 18) lors de l'étape d'intégration React.

## D2 — 2026-12-16 — Revenus : commandes `paid` + `shipped`

- Toutes les statistiques de chiffre d'affaires (ex. 26) utilisent les statuts `paid` et `shipped`, comme demandé dans l'énoncé de l'ex. 26 (« commandes paid ou shipped »).
- Les commandes `pending` sont exclues des revenus mais restent comptées dans le seed.

## D3 — 2026-12-16 — `monthly-revenue` : `year` optionnel validé

- `year` est optionnel ; s'il est fourni, il doit être un entier sur 4 chiffres (2000–2100) sinon 400. Le filtre est appliqué dans le `$match` initial.
- Sans année, tous les mois de toutes les commandes payées/expédiées sont renvoyés, triés par mois.

## D4 — 2026-12-16 — bcrypt : 10 tours au socle, mesure 10/12/14 à l'ex. 28

- Le socle Partie 2 applique 10 tours (exigence de `docs/partie2.pdf`). L'ex. 28 mesure 10/12/14, choisit et applique la valeur retenue **aux nouveaux comptes**. Les hashes existants restent valides car bcrypt stocke le coût dans le hash.
- La valeur finale et sa justification seront consignées ici après la mesure.

## D5 — 2026-12-16 — Modifications non committées préexistantes (front)

- `src/pages/Cart.jsx` et `src/pages/ProductDetails.jsx` contenaient une modification de devise `$` → `Dh` non committée, avec un bug (`aria-label` « Dh{item.title} »).
- Elles seront nettoyées lors de l'étape d'intégration du front : correction de l'`aria-label`, harmonisation de la devise (`ProductCard.jsx` et total du panier affichent encore `$`), puis commit séparé.

## D6 — 2026-12-16 — API en CommonJS, Express 4, Mongoose 8

- `docs/partie2.pdf` demande `npm init -y` (CommonJS) et Jest/Supertest ; Jest fonctionne sans configuration ESM expérimentale en CommonJS. Express 4 est stable et évite les changements de `req.query` d'Express 5, tout en gardant le middleware `sanitize` obligatoire.
- Mongoose 8 est la version stable compatible Node 26.
- Conséquence : `api/package.json` est indépendant du `package.json` ESM du front.

## D7 — 2026-12-16 — Champ utilisateur `name` (le « nom » de l'énoncé)

- L'énoncé décrit le champ « nom » ; le code utilise `name`, cohérent avec les autres champs anglais (`email`, `password`, `role`, `favorites`). Le front sera adapté (`name` au lieu de `username`).
- Les réponses d'API exposent `{ id, name, email, role }` et jamais `password`.

## D8 — 2026-12-16 — Recherche `q` par préfixe

- `q` est échappé puis compilé en `^q` insensible à la casse, pour rester indexable (explication demandée à l'ex. 23). Une recherche « contient » (`.*q.*`) reste décrite dans le rapport comme non indexable.

## D9 — 2026-12-16 — Détails de réponse des favoris et notation

- `POST /users/me/favorites/:productId` renvoie 200 avec la liste à jour (opération idempotente grâce à `$addToSet`), `DELETE` renvoie 204.
- `rating` est la moyenne des avis arrondie à une décimale ; `ratingCount` est le nombre d'avis. Un produit sans avis vaut `rating: 0`, `ratingCount: 0`.

## D10 — 2026-12-16 — Seed destructif mais protégé

- `npm run seed` vide les collections `users`, `products`, `orders`, `reviews` de la base ciblée avant d'insérer, pour être reproductible. Le script refuse de s'exécuter si `NODE_ENV=production` ou si la base n'est pas `catalogue` (sauf `SEED_ALLOW_ANY_DB=true`).
- Le compte admin par défaut est documenté dans le README ; son mot de passe est haché séparément, les 50 utilisateurs de démonstration partagent un seul hash bcrypt.

## D11 — 2026-12-16 — Replica set annoncé sur `localhost:27017`

- Conformément au guide et pour un accès depuis l'hôte (API et tests), `rs.initiate()` utilise `localhost:27017`. Si l'API est un jour conteneurisée, il faudra réinitier avec un nom d'hôte accessible depuis le réseau Docker ; ce point sera documenté dans le README.

## D12 — 2026-12-16 — Commande transactionnelle avec `withTransaction`

- `POST /orders` regroupe les lignes par produit et exécute les `findOneAndUpdate({ _id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } }, { session })` séquentiellement dans `session.withTransaction()`, puis `Order.create([...], { session })`. Aucun `Promise.all` dans la session ; `endSession()` est dans `finally`.
- Un produit inexistant répond 404, un stock insuffisant 400 ; la transaction est annulée et le stock des produits déjà traités est restauré (vérifié par `tests/transactions.test.js`).

## D13 — 2026-12-16 — Index composés

- `Product` utilise l'index `{ category: 1, price: 1 }` (l'index simple sur `category` a été retiré car il est redondant comme préfixe du composé).
- `Review` porte l'index unique `{ product: 1, user: 1 }` (unicité imposée) et l'index de pagination `{ product: 1, _id: -1 }`.
- `Order` porte `{ user: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }` et `{ createdAt: -1 }` pour les statistiques et les listes triées.

## D14 — 2026-12-16 — Benchmark sur collections brutes

- Le benchmark ex. 24 utilise les collections natives (`autoIndex: false`, pas de modèles Mongoose) pour que la mesure « avant index » soit réellement limitée à l'index `_id_` et que la base `catalogue_bench` contienne exactement 50 000 produits.
- Les mesures répétées côté client (7 exécutions, médiane) sont ajoutées en complément de `explain('executionStats')` pour comparer avec Prisma sur la même base de 50 000 lignes. La base PostgreSQL de benchmark est séparée (`catalogue_sql_bench`).

## D15 — 2026-12-16 — bcrypt : 10 tours retenus

- Mesure sur la machine du TP : 10 tours ≈ 164 ms, 12 tours ≈ 815 ms, 14 tours ≈ 2,29 s. La Partie 2 impose explicitement bcrypt avec 10 tours ; ce choix est conservé pour les nouveaux comptes (`BCRYPT_ROUNDS=10` dans `api/.env` et `.env.example`). En production, 12 tours peut être envisagé si le budget CPU le permet.
- Les tests utilisent `BCRYPT_ROUNDS=4` (`api/tests/setupEnv.js`) uniquement pour leur rapidité ; les comptes créés par l'API et le seed utilisent la variable d'environnement (10 par défaut).

## D16 — 2026-12-16 — Front branché sur l'API réelle

- `src/services/api.js` centralise les appels `/api/v1`, stocke le jeton dans `localStorage` (`catalogue_token`) et ajoute `Authorization: Bearer` automatiquement. Un 401 sur une requête authentifiée efface le jeton et déclenche l'événement `auth:unauthorized` qui vide le contexte utilisateur et redirige vers `/login`.
- Les produits de l'API (`_id`) sont normalisés en `id` côté front pour rester compatibles avec le panier de la Partie 1. La devise affichée est `Dh`, conformément à la modification locale préexistante du front.
- `ProtectedRoute` attend la fin de la vérification de session (`/auth/me`) avant de rediriger, pour éviter une redirection parasite au rechargement d'une page protégée.

## D17 — 2026-12-16 — Front : filtres, avis et statistiques

- Les filtres du catalogue sont appliqués par le bouton « Appliquer » (soumission du formulaire), ce qui remet la page à 1 et relance la requête avec `page`, `limit`, `q`, `category`, `minPrice`, `maxPrice`, `inStock` et `sort`. La pagination conserve les filtres appliqués.
- La fiche produit charge 5 avis à la fois ; « Charger plus » utilise `nextCursor`. Après publication d'un avis, la fiche et la première page d'avis sont rechargées pour afficher la note recalculée.
- `/admin` et `/admin/stats` sont protégés par `adminOnly` ; un compte `user` voit un message d'accès refusé sans appel aux routes `/stats`.

## D18 — 2026-12-16 — Collection Postman et rapport

- La collection Postman exportée est `docs/collection-postman.json` (format v2.1) : santé, authentification, produits, avis, favoris, statistiques, commandes, utilisateurs.
- Le rapport final `docs/RAPPORT.md` est limité à 3 pages et s'ouvre sur la conclusion de l'ex. 20 ; les sorties brutes restent dans `docs/mesures/`.
