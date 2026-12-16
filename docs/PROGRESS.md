# PROGRESS.md — Avancement Partie 3

## Cadrage et audit — ✅ FAIT

- Énoncés dans `docs/partie2.pdf` et `docs/partie3.pdf` (texte extrait dans les `.txt` voisins), plan recalé dans `docs/PLAN.md`.
- Front Partie 1 audité (11 tests verts, build OK) ; API absente, construite dans `api/` selon `docs/partie2.pdf` (D1).
- Choix et hypothèses consignés dans `docs/DECISIONS.md` (D1 à D18).

## Infrastructure — ✅ FAIT (vérifié : `docs/mesures/infra-rs-status.txt`)

- `docker-compose.yml` : MongoDB 8 en replica set `rs0` avec authentification et keyFile (`docker/mongo-entrypoint.sh`), PostgreSQL 17.
- Utilisateurs dédiés : `catalogue_app` (`readWrite` sur `catalogue`), `catalogue_test` (`readWrite` sur `catalogue_test` et `catalogue_bench`).
- `.env.example` à la racine, dans `api/` et `api-sql/` ; aucun `.env` versionné.

## API principale (`api/`) — ✅ FAIT

- Socle Partie 2 : Express 4, Mongoose 8, JWT, RBAC, CRUD produits, commandes, utilisateurs, validation, sanitize, erreurs centralisées.
- Ex. 21 : modèles `Review` et favoris, index uniques et de pagination, seed complet (50 utilisateurs, 30 produits, 300 avis, 200 commandes) lancé deux fois (`seed-run1.txt`, `seed-run2.txt`, `seed-verification.txt`).
- Ex. 22–23 : avis, favoris, filtres prix/stock/catégorie/recherche/tri, pagination par curseur des avis.
- Ex. 24 : benchmark 50 000 produits avant/après index (`benchmark-run1.txt`) — COLLSCAN 50 000 docs 73 ms → IXSCAN 1 749 docs 8 ms.
- Ex. 25 : N+1 mesuré (`n-plus-one.txt`) — 42 requêtes naïves → 2 requêtes avec `populate`, code naïf supprimé.
- Ex. 26 : trois routes `/stats/*` admin, comparaison agrégation vs `find`+`reduce` (`stats-compare.txt`).
- Ex. 27 : `POST /orders` transactionnel sur replica set (`tests/transactions.test.js`).
- Ex. 28 : sanitize, bcrypt 10 tours mesuré (`bcrypt-timing.txt`), moindre privilège (`least-privilege.txt`), démo d'injection sur branche non fusionnée (`injection-demo.txt`).

## Version SQL (`api-sql/`) — ✅ FAIT

- PostgreSQL + Prisma 7.10.1 épinglé, TypeScript ESM, port 3001.
- Schéma, migration, seed (50 users, 30 products, 300 reviews, 200 orders), routes produits/avis/top-clients/commandes transactionnelles.
- Preuves : `api-sql-smoke.txt`, `api-sql-benchmark.txt` (médiane Prisma 22,94 ms vs 26,42 ms Mongoose ; Index Scan 8,232 ms vs 8 ms), `api-sql-npm-ls.txt`, `api-sql-queries.txt`.

## Front React (ex. 18 + ex. 30) — ✅ FAIT

- `src/services/api.js` branché sur `/api/v1` via `VITE_API_URL`, jeton Bearer automatique, gestion 400/401/403, normalisation `id`.
- `AuthContext` réel (`/auth/login`, `/auth/me`, inscription, déconnexion, favoris), `ProtectedRoute` avec `adminOnly`.
- Catalogue filtrable (prix min/max, en stock, catégorie, recherche, tri, pagination retour page 1), fiche produit (note moyenne, `ratingCount`, avis « Charger plus », formulaire avec 409 exact et 401 → `/login`), cœur favori, `/favoris`, `/commandes`, `/admin` CRUD, `/admin/stats` trois tableaux.
- Vérifié : `npm test` 19/19 (`docs/mesures/front-tests.txt`), `npm run build` OK (`docs/mesures/front-build.txt`).
- Refonte visuelle : direction papier chaud/encre/accent safran, serif éditorial pour les titres de page, jeux d'icônes SVG maison, toasts après chaque action, cœur favori animé. Vérifié : 19/19 tests, build OK, contrôle visuel dans Brave (bureau et mobile 390 px).
- Page `/admin/stats` enrichie : résumé des états de commande, dernières commandes, top clients classés, barres de CA par catégorie et par mois ; une URL doublée (`/admin/stats/admin/stats`) redirige vers la page réelle.

## Tests API et livrables (ex. 31) — ✅ FAIT

- 36 tests Jest/Supertest (8 suites) sur `catalogue_test` ; couverture 93,88 % instructions (`docs/mesures/api-coverage.txt`).
- `README.md` (installation, replica set, PostgreSQL, seed, tests, benchmark, sauvegarde, TLS, rotation des secrets).
- `docs/collection-postman.json` (v2.1 : auth, produits, avis, favoris, stats, commandes, utilisateurs).
- `docs/RAPPORT.md` (3 pages max) et `docs/DECISIONS.md`.

## Simplification du code (sans changement de comportement)

- Baseline avant simplification : API 36 tests verts (8 suites), front 19 tests verts (7 fichiers), build front OK (`docs/mesures/simplification-baseline-*.txt`) ; tag `avant-simplification` sur le commit de départ.
- Objectif : code clair pour expliquer et modifier sans aide — fonctions courtes, étapes explicites, commentaires en français (rôle du fichier en tête, séparateurs, pourquoi sur les parties difficiles), suppression du code mort. Routes, codes HTTP, arborescence, `wrap`, `withTransaction`, pipelines et Prisma 7 inchangés.
- [x] Correctifs de régressions de la simplification : déclarations supprimées par erreur restaurées (`validate.js` : `validationResult` ; `auth.js` : `jwt` + `httpError` ; `authorize.js` et `validateObjectId.js` : `httpError` ; `reviewController.js` : `mongoose`, `Review`, `Product`, `httpError` ; `userController.js` : `User` ; `ProductDetails.jsx` : `useLocation` et état `favoriteError` ; `Login.jsx` : redirection après connexion ; `Register.jsx` : `useNavigate`). Vérifié : API 36/36, front 19/19, parcours complet dans le navigateur (connexion admin, inscription, favoris, panier, commande, statistiques, contrôle admin, déconnexion).
- [x] Nettoyage final : scripts jetables (`install-eslint.js`, `install.ps1`, `start.ps1`, `stop.ps1`), rapports intermédiaires (`INSTRUCTIONS.txt`, `RAPPORT_BILAN.txt`) et ancien guide de la Partie 1 (`guide.md`) supprimés ; `docs/GUIDE.md` corrigé (démarrage sans script, recherche `.*q.*`, port occupé sous Windows).
- [x] `api/` racine, `config/`, `models/`, `utils/` : en-têtes de fichiers (vérifié : tests API verts, voir mesure de fin d'étape).
- [ ] `api/src/middlewares/` : en-têtes et pourquoi (`sanitize`, `errorHandler`).
- [ ] `api/src/controllers/` : suppression de l'export mort de `refreshProductRating`, `me` réutilise `publicUser`, filtre prix explicite, commentaires curseur/transaction/pipelines.
- [ ] `api/src/routes/` : chaînes de validation multilignes, fabrique `buildRules` remplacée par deux listes explicites (création / modification).
- [ ] `api/src/scripts/` : statuts du seed en boucles explicites, stages du benchmark en parcours itératif commenté.
- [ ] `api-sql/` : ternaire `orderBy` remplacé par if/else, validation de commande découpée, statuts du seed SQL en boucles.
- [ ] `src/services/`, `src/context/` : suppression de `deleteReview` sans appelant, `getMe` direct, `isFavorite` simplifié, pourquoi du contexte d'authentification.
- [ ] `src/pages/`, `src/components/`, `App.jsx`, `main.jsx` : état d'`AdminStats` en `useState` séparés (style des autres pages), en-têtes et séparateurs.

## Reste à faire

- Optionnel (bonus ex. 32) : recherche plein texte `$text`, service API dans `docker-compose`, cache de statistiques, script de sauvegarde, soft delete.
