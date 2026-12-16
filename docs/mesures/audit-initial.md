# Audit du dépôt — après réception des énoncés

Date : 2026-12-16. Commandes et sorties brutes : `prompt0-front-tests.txt`, `prompt0-front-build.txt`, `prompt0-versions.txt`.

## Énoncés

- `docs/partie2.pdf` : 6 pages, texte extrait dans `docs/partie2.txt`.
- `docs/partie3.pdf` : 7 pages, texte extrait dans `docs/partie3.txt`.
- Contrôle : routes, codes, arborescence et modèles du plan sont issus de ces textes, pas d'une supposition.

## Projet audité

- `catalogue-react` : front React/Vite de la Partie 1. ESM, JavaScript/JSX. Node v26.15.0, npm 11.21.3, Vite 5.4.21, React 18.3.1, React Router 6.30.6, Vitest 2.1.9.
- `src/services/api.js` pointe encore sur `https://dummyjson.com` (Partie 1) ; l'authentification est simulée dans `src/context/AuthContext.jsx`.
- Aucun dossier `api/`, aucun modèle Mongoose, aucun test Jest/Supertest, aucun `.env`, aucun `docker-compose.yml`, aucun README.
- Tests front : 4 fichiers, 11 tests verts. Build : 50 modules, ~1,6 s.
- Docker CLI 29.5.3 ; démon démarré et opérationnel. MongoDB local 9.0.9 présent mais arrêté et non configuré en replica set ; Compass présent (client graphique uniquement).
- Aucun secret dans l'historique Git (4 commits, fichiers du front uniquement).

## Écarts avec la Partie 2

L'API demandée par `docs/partie2.pdf` est absente : elle est construite dans `api/` (voir D1). Le front n'est pas encore branché sur une API réelle (ex. 18 de la Partie 2) ; cette intégration sera faite avec l'ex. 30.

## Conséquence

Le socle Partie 2 est un prérequis de la Partie 3. Il est développé et testé avant les exercices 20 à 31, dans un commit séparé, conformément au plan.
