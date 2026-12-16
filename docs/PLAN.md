# PLAN.md — Partie 3 (exercices 20 à 31) : checklist et vérification

> Source provisoire : guide des prompts fourni par l'utilisateur (Prompts 0–9).
> **Chaque ligne marquée [PDF] doit être confirmée contre `docs/partie3.pdf` (et `docs/partie2.pdf` pour les rappels Partie 2) dès que les PDF sont copiés dans `docs/`** — routes exactes, codes HTTP, noms de fichiers/champs, arborescence, « Règles imposées » et barème ne se devinent pas.
> Règles permanentes : voir `AGENTS.md`. Suivi : `docs/PROGRESS.md`. Ambiguïtés : `docs/DECISIONS.md`. Mesures : `docs/mesures/`.

## Prérequis généraux (tous exercices)

- [ ] `docs/partie2.pdf` + `docs/partie3.pdf` présents et lisibles (extraction `pdftotext` si besoin), sinon STOP — ne jamais deviner. [PDF]
- [ ] Arborescence, routes, codes HTTP, noms de champs **exactement** comme l'énoncé [PDF] ; style/module/MVC existants conservés ; pas de montée de version majeure.
- [ ] Tests existants toujours verts à chaque commit ; tests API sur base de test séparée (jamais la base dev).
- [ ] Commit par exercice : `feat(exNN): ...` ; correctifs Partie 2 dans un commit séparé avant l'ex. 20.
- [ ] Chaque mesure chiffrée = commande exécutée, sortie brute dans `docs/mesures/`.
- [ ] Commentaires/UI/README/rapport en français.

---

## Prompt 1 — Infrastructure + ex. 20 (choix de la base) et 21 (seed)

### Infrastructure (avant ex. 20)
- [ ] Corriger d'abord les problèmes Partie 2 relevés à l'audit (commit séparé). [Bloqué tant que l'API Partie 2 n'est pas localisée — D1]
- [ ] `mongodump` de l'existant **avant** tout changement de setup. Preuve : restauration testée, sortie dans `docs/mesures/`.
- [ ] MongoDB en **replica set `rs0`** (transactions) **avec authentification activée** [PDF: ex. 20/28] :
  - `docker-compose.yml` (à la racine du projet API ou monorepo selon [PDF]) générant le `keyFile` **dans le conteneur** (évite les permissions Windows), root créé depuis variables d'env, initiation `rs0` hôte `localhost:27017`.
  - Vérif : `rs.status()` sauvegardé.
  - Si Atlas : garder Atlas + procédure exacte des clics pour l'utilisateur restreint (à confirmer selon le setup réel).
- [ ] Utilisateur app restreint : `readWrite` **uniquement** sur la base app. Utilisateur test/bench séparé avec droits sur les bases test/bench (pas l'utilisateur app).

### Ex. 20 — Choix de la base (MongoDB vs SQL) [PDF]
- [ ] Conclusion écrite ≤ 10 lignes (elle ouvre `docs/RAPPORT.md` — Prompt 7).
- Vérif : texte relu vs critères de l'énoncé ; sauvée dans `docs/RAPPORT_notes.md` puis reprise au rapport.

### Ex. 21 — Seed [PDF]
- [ ] ~50 users, ~300 reviews, ~200 orders sur 12 mois, dates aléatoires ; mix orders `pending`/`paid`/`shipped`.
- [ ] Hash bcrypt calculé **une fois** et réutilisé ; compte admin toujours fonctionnel.
- [ ] Paires `(product, user)` des reviews **uniques** (index unique, pas seulement par construction).
- [ ] `createdAt/updatedAt` manuels : insertion avec `timestamps` désactivés (Mongoose écraserait sinon).
- [ ] Reviews **triées par `createdAt` croissant avant insertion** → ordre `_id` = ordre de date (pagination par `_id`, plus récent d'abord).
- [ ] `await Review.init()` avant insertion, puis `getIndexes()` affiché/sauvegardé.
- [ ] Après seed : recalcul `rating` + `ratingCount` par **agrégation**.
- Vérif : seed lancé **2× depuis un état propre**, comptes de documents imprimés et sauvegardés.

## Prompt 2 — Ex. 22 (avis) et 23 (favoris + requêtes avancées)

### Ex. 22 — Avis [PDF : routes/codes exacts]
- [ ] Routes imbriquées produits/avis avec `Router({ mergeParams: true })`.
- [ ] Doublon avis → **409** via erreur **11000** de l'index unique (pas de pré-check applicatif). [PDF code]
- [ ] IDs castés `new mongoose.Types.ObjectId()` dans `aggregate()` ; produit sans avis → `rating: 0, ratingCount: 0`.
- [ ] Suppression de l'avis d'autrui → **403** sauf admin ; produit/avis inconnu → **404**.
- [ ] Tests : `tests/reviews.test.js`.
- Vérif : suite verte + `curl` succès **et** erreurs de chaque route, codes affichés.

### Ex. 23 — Favoris + requêtes avancées [PDF]
- [ ] `GET /users/me/favorites` non capturé par les routes admin users ni `/:id` (ordre des routes).
- [ ] Pagination curseur : `limit` défaut 10, max 50, lecture `limit+1`, `nextCursor: null` en fin, curseur invalide → **400**.
- [ ] Recherche `q` : échapper les caractères regex ; filtres combinables avec **tous** les paramètres Partie 2 [PDF].
- [ ] `select()` + `lean()` sur les listes ; mot de passe jamais exposé, y compris via `populate()`.
- [ ] Tests : `tests/favorites.test.js`.
- Vérif : suite verte + `curl` succès/erreurs ; **ne jamais exposer `password`** dans les réponses vérifiées.
- [ ] **Règle imposée — livrable écrit** : explications « regex préfixe vs "contains" » et « curseur vs skip » dans `docs/RAPPORT_notes.md`. [PDF]

## Prompt 3 — Ex. 24 (index), 25 (N+1), 26 (agrégation)

### Ex. 24 — Index + benchmark [PDF : index cible]
- [ ] Base `catalogue_bench`, **50 000** produits en batches `insertMany`.
- [ ] État « avant » réel : `autoIndex` désactivé / index déposés → preuve `COLLSCAN`.
- [ ] Enregistrer avant/après `{ category: 1, price: 1 }` [PDF] : arbre de stages complet (dont `SORT`), `totalDocsExamined`, `nReturned`, `executionTimeMillis`.
- [ ] `explain()` prouvant l'usage de `{ product: 1, _id: -1 }` par la pagination des avis.
- Vérif : sorties brutes dans `docs/mesures/` ; tableau avant/après au rapport (Prompt 7).

### Ex. 25 — N+1 [PDF]
- [ ] Version naïve **temporaire** : compter les requêtes pour **exactement 20 orders** avec `mongoose.set('debug', true)` ; corriger ; recompter ; sauver les deux logs ; supprimer la version naïve et remettre `debug` off.
- Vérif : les deux comptes dans `docs/mesures/` + tableau au rapport.

### Ex. 26 — Statistiques / agrégation [PDF : routes exactes]
- [ ] `$match` en **premier** stage partout.
- [ ] `top-customers` : exclure `password` explicitement après `$lookup`, **≤ 5** résultats.
- [ ] Revenus : `paid` + `shipped` (D2).
- [ ] `monthly-revenue` : `year` optionnel validé (D3).
- [ ] Comparaison hors-route : même statistique en `find()` + `reduce()` (script), totaux identiques aux deux méthodes.
- [ ] Tests : `tests/stats.test.js`.
- Vérif : suite verte + égalité des totaux prouvée par script, sorties dans `docs/mesures/`.

## Prompt 4 — Ex. 27 (transactions) et 28 (sécurité)

### Ex. 27 — Transactions [PDF : codes Partie 2 conservés]
- [ ] `session.withTransaction()` ; `{ session }` passé à **chaque** opération ; `Order.create([doc], { session })`.
- [ ] Aucun `Promise.all` dans la transaction ; callback pouvant être rejoué → items/total construits **dans** le callback.
- [ ] `endSession()` en `finally` ; prix recalculé côté serveur.
- [ ] Test : 2ᵉ produit en rupture → **aucune** commande créée **et** stock du 1ᵉʳ produit inchangé.
- [ ] Tests : `tests/transactions.test.js` (replica set requis).
- Vérif : suite verte ; rollback prouvé par le test ci-dessus.

### Ex. 28 — Sécurité [PDF]
- [ ] **Sanitize** récursif `req.body` + `req.query` : clés commençant par `$` ou contenant `.` → **400** ; middleware après `express.json()`, avant les routes.
- [ ] Si Express 5 : `req.query` en lecture seule et parser `simple` par défaut → régler `query parser` sur `extended` (ou rejeter aussi la forme plate `price[$gt]`) ; tester une **query string** malicieuse, pas seulement un body. [Version Express à confirmer à l'audit API]
- [ ] `isString()` + `String()` sur les valeurs sensibles.
- [ ] Démo injection NoSQL : **branche dédiée `demo/nosql-injection`**, base locale uniquement ; si express-validator bloque déjà, retirer cette protection **sur la branche démo seulement** ; enregistrer le comportement réel dans `docs/mesures/` ; revenir sur `main` ; **ne jamais merger** la branche démo.
- [ ] bcrypt : mesurer 10 / 12 / 14 rounds, choisir et justifier (Partie 2 = 10 → changement nouveaux comptes expliqué, D4).
- [ ] Prouver que l'utilisateur restreint ne peut pas lire une autre base (commande + sortie).
- [ ] Documenter `mongodump`/`mongorestore`, TLS et rotation des secrets dans `README.md`.
- [ ] Tests : `tests/security.test.js`.
- Vérif : suite verte + sorties démo/preuves dans `docs/mesures/`.

## Prompt 5 — Ex. 29 : version PostgreSQL / Prisma

- [ ] Nouveau dossier `api-sql/`, port **3001** [PDF]. **Prisma 7 épinglé** : `prisma@7`, `@prisma/client@7`, `@prisma/adapter-pg@7` (+ `pg`, `dotenv`) ; vérifier `npm ls`. ⚠️ `npm install prisma` seul installe le RC Prisma 8 (pas de lecture de `schema.prisma`, pas de `migrate`) — doc officielle Prisma ORM **7** uniquement.
- [ ] PostgreSQL Docker ajouté à `docker-compose.yml` ; `DATABASE_URL` en `.env`, configurée via `prisma.config.ts`.
- [ ] TypeScript ESM lancé avec `tsx` ; generator avec chemin de sortie explicite ; adapter `PrismaPg`.
- [ ] **Six modèles** [PDF : noms/champs exacts] ; clé composite sur `Favorite` ; `@@unique([userId, productId])` sur `Review` ; `onDelete: Cascade` où pertinent.
- [ ] `prisma migrate dev` puis `prisma generate`, puis seed depuis DummyJSON (users, reviews, orders).
- [ ] Les trois routes [PDF], dont **les deux versions de top-customers** : (a) `groupBy` + `findMany`, (b) `$queryRaw` paramétré avec `JOIN`/`GROUP BY`/`HAVING` — résultats identiques. **Jamais** `$queryRawUnsafe`. Gérer la sérialisation JSON `BigInt`/`Decimal`.
- [ ] `log: ['query']` pour prouver l'absence de N+1 ; création de commande via `prisma.$transaction`, sûre contre un stock négatif.
- [ ] Tableau comparatif Mongoose/Prisma : temps mesuré sur **50 000 lignes**, même requête, index comparables, plusieurs runs, **médiane**, base bench séparée.
- Vérif : chaque route testée au `curl`, résultats sauvegardés ; versions `npm ls` dans `docs/mesures/`.

## Prompt 6 — Ex. 30 : intégration React (front existant, 6 points) [PDF]

- [ ] Tous les appels via `services/api.js` ; réutiliser `AuthContext`, routes protégées, gestion d'erreurs Partie 2. (Aujourd'hui : DummyJSON en dur + auth simulée — à brancher sur l'API.)
- [ ] Message 409 exact : « Vous avez déjà noté ce produit » ; 401 → `/login`.
- [ ] Bouton cœur sur les cartes **et** la page produit ; `/favoris` protégée ; filtres prix + stock combinés à la recherche et à la pagination (retour page 1 à chaque changement de filtre).
- [ ] `/admin/stats` réservée aux admins ; trois tableaux/graphiques simples. (Aujourd'hui : `/admin` protégée sans notion de rôle.)
- [ ] États chargement / erreur / vide. Aucune nouvelle librairie UI.
- [ ] Tests Vitest : afficher et soumettre un avis ; ajouter/retirer un favori ; accès refusé à `/admin/stats` pour un utilisateur simple.
- Vérif : tests + `npm run build` verts ; les deux serveurs démarrés ; chaque flux testé au navigateur **si outil navigateur disponible**, sinon checklist manuelle fournie (ne pas prétendre que ça marche).

## Prompt 7 — Ex. 31 : tests, rapport, livrables [PDF : chaque bullet]

- [ ] **≥ 12 tests** Jest/Supertest couvrant **chaque bullet** de l'ex. 31, vérifiés un par un [PDF]. Tests transactions sur replica set.
- [ ] `jest --coverage` ; commenter les fichiers non couverts.
- [ ] Collection Postman/Insomnia mise à jour (reviews, favorites, stats) et exportée.
- [ ] `.env.example` pour les **trois** projets (front, api, api-sql le cas échéant) [PDF].
- [ ] `README.md` : installation, replica set, PostgreSQL, seed, tests.
- [ ] `docs/RAPPORT.md` en français, **max 3 pages**, commençant par la conclusion ex. 20 (≤ 10 lignes) ; comparaison des bases ; imbrication vs référence ; index avant/après + coût d'index ; comptes N+1 ; préfixe vs contains ; curseur vs skip ; `$match` d'abord et pipeline vs `reduce` ; ACID en 5 lignes ; injections, bcrypt, secrets ; tableau Mongoose vs Prisma + conclusion.
- [ ] Export PDF du rapport ; **nombre de pages vérifié** (≤ 3).

## Prompt 8 — Audit final (nouvelle session, correcteur strict)

- [ ] Depuis un état propre (clone neuf en dossier temporaire, conteneurs neufs sur nouveaux volumes — **sans supprimer les volumes existants de l'utilisateur**, `npm ci`) : suivre **uniquement** le README ; démarrer les bases, seeder, lancer tous les tests, builder le front, appeler chaque route **y compris chaque code d'erreur** de l'énoncé.
- [ ] Vérifier chaque sous-tâche, chaque « Règle imposée », l'arborescence, chaque livrable, chaque ligne de barème [PDF].
- [ ] Aucun secret dans l'historique git ; chaque chiffre du rapport ↔ un fichier `docs/mesures/`.
- [ ] Tableau : exigence | OK/KO | preuve. Corriger tous les KO, re-vérifier, estimer la note avec risques restants honnêtes.

## Prompt 9 (optionnel, bonus +2) — branche `bonus`, seulement si audit Prompt 8 propre

- [ ] (1) Recherche full-text : index texte sur titre + description, `$text` trié par score, sans casser `q`.
- [ ] (2) Cache des statistiques invalidé à chaque nouvelle commande.
- [ ] (3) `docker-compose.yml` démarrant MongoDB replica set + PostgreSQL + l'API.
- [ ] Ajouter les tests, tout lancer, merger **seulement si tout passe**.

---

## Livrables attendus (à recouper avec le barème [PDF])

`docker-compose.yml` · seed ex. 21 · routes ex. 22/23/26/27/29 · `api-sql/` Prisma 7 · intégration front ex. 30 · tests Jest/Supertest (≥ 12) + Vitest ex. 30 · couverture · collection Postman/Insomnia exportée · `.env.example` ×3 · `README.md` · `docs/RAPPORT.md` (≤ 3 pages) + export PDF · `docs/mesures/` (brut de toutes les mesures) · `docs/PROGRESS.md` à jour · branche démo non mergée · (bonus) branche `bonus`.

## Codes HTTP déjà imposés par le guide (à recouper avec [PDF])

409 doublon avis (11000) · 403 suppression avis d'autrui (sauf admin) · 404 produit/avis inconnu · 400 curseur invalide · 400 clé `$`/`.` dans body/query · 401 → redirection `/login` côté front · codes Partie 2 inchangés pour les transactions.
