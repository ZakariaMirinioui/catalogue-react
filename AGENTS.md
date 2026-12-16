# AGENTS.md — Règles permanentes (Partie 3)

> Créé au Prompt 0 (audit, aucun code fonctionnel). À lire avant tout prompt suivant.

## Source de vérité

- `docs/partie3.pdf` est la source de vérité pour la Partie 3 ; `docs/partie2.pdf` pour le contexte Partie 2.
- Routes exactes, codes HTTP, noms de fichiers, arborescence, noms de champs : **tels qu'écrits dans les énoncés**. Aucun renommage, aucun extra sauf demande explicite.
- Si un PDF est illisible : extraire le texte (`pdftotext` ou script). Si l'extraction échoue, **s'arrêter et le signaler** — ne jamais deviner l'énoncé.
- ⚠️ État au Prompt 0 (2026-12-16) : les deux PDF sont **absents** de ce dépôt (voir `docs/PROGRESS.md` / `docs/DECISIONS.md`). Le plan (`docs/PLAN.md`) est donc dérivé du guide des prompts fourni par l'utilisateur et marqué « à confirmer contre les PDF ». Copier les PDF dans `docs/` avant le Prompt 1.

## Style et structure

- Garder le style existant, le système de modules et la structure MVC en place.
  - Front actuel (`catalogue-react`) : **ESM** (`"type": "module"`), JavaScript/JSX (pas de TypeScript), Vite 5, React 18, React Router 6, Vitest 2 + React Testing Library.
  - API Partie 2 : emplacement/style **à confirmer** (absente de ce dépôt au Prompt 0 — voir audit). Ne pas la présumer CommonJS/ESM ni JS/TS avant de l'avoir lue.
- Ne pas mettre à jour les versions majeures des dépendances existantes.
- Prisma : épingler la **v7** explicitement (`prisma@7`, `@prisma/client@7`, `@prisma/adapter-pg@7`) — voir `docs/PLAN.md` ex. 29. Ne jamais utiliser la doc Prisma 8.

## Mesures et preuves

- Ne jamais inventer une mesure, un résultat de test ou une sortie de commande.
- Tout chiffre du rapport/de la revue de code provient d'une commande réellement exécutée, sauvegardée sous `docs/mesures/`.
- Sorties Prompt 0 sauvegardées : `docs/mesures/prompt0-front-tests.txt`, `prompt0-front-build.txt`, `prompt0-versions.txt`, `prompt0-audit.md`.

## Secrets

- Ne jamais committer `.env` ni de secret. Garder `.env.example` à jour (noms de variables uniquement, jamais de valeurs réelles dans les rapports).
- `.gitignore` doit ignorer `.env` (corrigé au Prompt 0).

## Tests

- Tous les tests existants doivent continuer à passer. Ne jamais supprimer, sauter (`skip`) ou affaiblir un test pour le faire passer.
- Les tests ne doivent **jamais** toucher la base de développement : bases séparées test/bench, utilisateurs dédiés (voir Prompt 1 : l'utilisateur restreint app n'a pas de droits sur les bases test/bench).

## Commits et langue

- Commit après chaque exercice : `feat(exNN): ...` (voir aussi `docs/PLAN.md`).
- Les commits des correctifs Partie 2 (Prompt 1, infrastructure) sont séparés des commits d'exercice.
- Commentaires, messages d'UI, README et rapport : **en français**.

## Suivi

- Après chaque étape, mettre à jour `docs/PROGRESS.md` (fait, vérifié comment, reste à faire).
- Si l'énoncé est ambigu : choisir la lecture la plus simple et la noter dans `docs/DECISIONS.md`. Ne demander à l'utilisateur que si l'on est bloqué ou si une action détruirait des données.

## État des lieux au Prompt 0 (résumé — détail dans `docs/mesures/prompt0-audit.md`)

- Ce dépôt = front Partie 1 uniquement (DummyJSON codé en dur dans `src/services/api.js`, auth simulée mot de passe `admin`). Aucun code API/Express/Mongoose/Prisma, aucun `docker-compose.yml`, aucun `.env`.
- Modifications non committées préexistantes : `src/pages/Cart.jsx`, `src/pages/ProductDetails.jsx` (devise `Dh`, dont un bug `aria-label` « Dh{title} » à corriger lors du nettoyage, pas au Prompt 0).
- Docker CLI installé (29.5.3) mais démon Docker Desktop **non démarré** au moment de l'audit.
