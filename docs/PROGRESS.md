# PROGRESS.md — Avancement Partie 3

## Prompt 0 — Audit et règles (2026-12-16) — ✅ FAIT (aucun code fonctionnel)

Fait :
- Exploration complète de ce dépôt + dossiers voisins (`catalogue-produits`, `catalogue-react - Copy`) + recherche récursive de PDFs sous `TPs & TDs\`.
- Tests front lancés : **11/11 passés** (4 fichiers) ; build de production OK ; sorties brutes dans `docs/mesures/prompt0-front-tests.txt`, `prompt0-front-build.txt`, `prompt0-versions.txt`.
- Audit écrit : `docs/mesures/prompt0-audit.md` (arborescence, ESM/JS, versions installées Node v26.15.0/npm 11.21.3, Docker CLI 29.5.3 présent mais démon éteint, aucun `.env`/secret, aucun Express/Mongoose/Jest/Prisma).
- `AGENTS.md` créé (règles permanentes imposées par le Prompt 0) ; `.gitignore` complété avec `.env`.
- `docs/PLAN.md` créé : checklist ex. 20–31 + infrastructure + Prompt 8/9, chaque ligne avec sa vérification ; lignes [PDF] à confirmer contre les énoncés.
- `docs/DECISIONS.md` (D1–D5) et `docs/RAPPORT_notes.md` (squelette Prompt 2/7) créés.

Vérifié comment : commandes `npm test`, `npm run build`, `npm ls --depth=0`, `docker --version`/`docker info`, `git status/log/ls-files/diff`, recherches de fichiers — résultats dans `docs/mesures/`, aucun chiffre inventé.

⚠️ Bloquants découverts (voir D1) :
1. **Aucun PDF** (`docs/partie2.pdf`, `docs/partie3.pdf` absents partout où cherché) → l'utilisateur doit les copier dans `docs/` (étape « avant de commencer » du guide, 5 min), committer, démarrer Docker Desktop.
2. **Aucune API Partie 2 dans ce dépôt** (front DummyJSON seul) → indiquer où vit l'API (autre repo/chemin), ou confirmer qu'elle doit être créée/restaurée au Prompt 1. Sans cela, les ex. 20–28 et 30 sont impossibles sans deviner — ce que le Prompt 0 interdit.
3. Modifications non committées préexistantes (`Cart.jsx`, `ProductDetails.jsx`, devise `Dh` + bug `aria-label`) laissées intactes → à nettoyer dans le commit séparé du Prompt 1 (D5).

Reste à faire : Prompt 1 (infrastructure replica set + auth, correctifs Partie 2 en commit séparé, ex. 20–21) — **non démarré**, en attente des deux bloquants ci-dessus et du feu vert après revue de cet audit/plan.

## Prompts suivants

- Prompt 1 — Infrastructure, choix de la base (ex. 20), seed (ex. 21) : ⬜ non démarré
- Prompt 2 — Avis (ex. 22), favoris/requêtes avancées (ex. 23) : ⬜ non démarré
- Prompt 3 — Index (ex. 24), N+1 (ex. 25), agrégation (ex. 26) : ⬜ non démarré
- Prompt 4 — Transactions (ex. 27), sécurité (ex. 28) : ⬜ non démarré
- Prompt 5 — PostgreSQL/Prisma (ex. 29) : ⬜ non démarré
- Prompt 6 — Intégration React (ex. 30) : ⬜ non démarré
- Prompt 7 — Tests/rapport/livrables (ex. 31) : ⬜ non démarré
- Prompt 8 — Audit final (nouvelle session) : ⬜ non démarré
- Prompt 9 — Bonus (optionnel) : ⬜ non démarré
