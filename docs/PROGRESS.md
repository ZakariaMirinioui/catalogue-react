# PROGRESS.md — Avancement Partie 3

## Cadrage et audit — ✅ FAIT

- Énoncés récupérés et copiés dans `docs/partie2.pdf` et `docs/partie3.pdf` ; texte extrait dans `docs/partie2.txt` et `docs/partie3.txt` (7 pages + 6 pages).
- Plan recalé sur l'énoncé réel (`docs/PLAN.md`) : ex. 20 choix de base, ex. 21 modélisation + seed, ex. 22 avis + favoris, ex. 23 filtres + curseur, ex. 24 index, ex. 25 N+1, ex. 26 stats, ex. 27 transactions, ex. 28 sécurité, ex. 29 Prisma, ex. 30 front, ex. 31 tests, bonus ex. 32.
- Audit du dépôt : front Partie 1 seul, API absente ; décision de construire `api/` selon `docs/partie2.pdf` (D1).
- Tests front : 11/11 verts ; build OK ; sorties dans `docs/mesures/prompt0-*.txt`.
- Règles permanentes mises à jour dans `AGENTS.md` ; choix techniques dans `docs/DECISIONS.md`.

## Socle API Partie 2 — 🔄 EN COURS

- Arborescence `api/` créée selon l'énoncé.
- Modèles User, Product, Order ; authentification JWT, RBAC, CRUD produits, commandes, utilisateurs.
- Tests Jest/Supertest à écrire et exécuter.

## Étapes suivantes

- Infrastructure Docker : MongoDB replica set + auth + utilisateurs dédiés, PostgreSQL.
- Ex. 20 et 21 : document de choix, modèles Review/favoris, seed complet.
- Ex. 22–31 : avis/favoris, requêtes, index, N+1, stats, transactions, sécurité, Prisma, front, tests.
- Audit final depuis un état propre.
