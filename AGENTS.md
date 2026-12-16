# AGENTS.md — Règles permanentes (Partie 3)

> Dernière mise à jour : réception des énoncés PDF et recalage du plan.

## Source de vérité

- `docs/partie3.pdf` est la source de vérité pour la Partie 3 ; `docs/partie2.pdf` pour le contexte Partie 2. Les deux sont présents ; le texte extrait est dans `docs/partie3.txt` et `docs/partie2.txt`.
- Routes exactes, codes HTTP, noms de fichiers, arborescence, noms de champs : **tels qu'écrits dans les énoncés**. Aucun renommage, aucun extra sauf demande explicite.
- Si un PDF est illisible : extraire le texte (`pypdf`, `pdftotext` ou script). Si l'extraction échoue, **s'arrêter et le signaler** — ne jamais deviner l'énoncé.
- En cas de contradiction entre le guide de prompts et les PDF, **les PDF gagnent**. Les écarts déjà relevés sont dans `docs/DECISIONS.md`.

## Style et structure

- Front (`catalogue-react`) : **ESM**, JavaScript/JSX, Vite 5, React 18, React Router 6, Vitest 2 + React Testing Library. Conserver ce style.
- API principale (`api/`) : **CommonJS**, Express 4, Mongoose 8, Jest 29 + Supertest (choix documenté en D6). Arborescence imposée par `docs/partie2.pdf` et `docs/partie3.pdf`.
- Version SQL (`api-sql/`) : **TypeScript ESM**, `tsx`, Prisma **7 épinglé** (`prisma@7`, `@prisma/client@7`, `@prisma/adapter-pg@7`). Ne jamais utiliser la documentation Prisma 8.
- Ne pas mettre à jour les versions majeures des dépendances existantes sans raison validée.

## Mesures et preuves

- Ne jamais inventer une mesure, un résultat de test ou une sortie de commande.
- Tout chiffre du rapport/de la revue de code provient d'une commande réellement exécutée, sauvegardée sous `docs/mesures/`.
- Sorties déjà archivées : tests/build/versions du front, audit, et toutes les sorties des exercices suivants.

## Secrets

- Ne jamais committer `.env` ni de secret. Garder `.env.example` à jour (noms de variables uniquement).
- `.gitignore` ignore `.env`, `.env.*`, `node_modules`, `dist`, les volumes et les keyFiles. Les secrets réels restent en local.

## Tests

- Tous les tests existants doivent continuer à passer. Ne jamais supprimer, sauter (`skip`) ou affaiblir un test pour le faire passer.
- Les tests ne doivent **jamais** toucher la base de développement : `catalogue_test` et `catalogue_bench` avec l'utilisateur de test dédié.
- Tests API : Jest + Supertest, base de test distincte, replica set pour les transactions.

## Commits et langue

- Un commit par étape fonctionnelle, message humain et descriptif, en français, par exemple `feat(api): construire l'API du catalogue` ou `feat(donnees): ajouter les avis et les favoris`. Ne pas utiliser les noms de prompts, de phases ou de conversations.
- Les correctifs du socle (Partie 2) restent séparés des exercices de la Partie 3.
- Commentaires, messages d'UI, README et rapport : **en français**.

## Suivi

- Après chaque étape, mettre à jour `docs/PROGRESS.md` (fait, vérifié comment, reste à faire).
- Si l'énoncé est ambigu : choisir la lecture la plus simple et la noter dans `docs/DECISIONS.md`. Ne demander à l'utilisateur que si l'on est bloqué ou si une action détruirait des données.

## État des lieux

- Front : Partie 1 opérationnelle (11 tests verts, build OK), pas encore branchée sur l'API.
- API : absente au départ ; construction dans `api/` selon `docs/partie2.pdf`, puis enrichissement selon `docs/partie3.pdf`.
- Infrastructure : Docker Desktop opérationnel ; MongoDB et PostgreSQL via `docker-compose.yml` (replica set `rs0`, authentification, keyFile généré dans le conteneur).
