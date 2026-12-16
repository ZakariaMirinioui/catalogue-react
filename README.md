# Catalogue Produits — Parties 1 à 3

Application de catalogue produits :

- **Front-end React (Vite)** à la racine (`src/`), sur `http://localhost:5173` ;
- **API principale** dans `api/` (Node.js, Express 4, MongoDB/Mongoose, JWT, Jest/Supertest) sur `http://localhost:3000`, préfixe `/api/v1` ;
- **Version SQL comparative** dans `api-sql/` (TypeScript ESM, PostgreSQL, Prisma 7) sur `http://localhost:3001` ;
- **Documentation et mesures** dans `docs/` (rapport, plan, décisions, sorties de commandes).

## Prérequis

- Node.js et npm (mesures de référence : Node v26.15.0, npm 11.21.3) ;
- Docker Desktop avec `docker compose` (MongoDB 8 et PostgreSQL 17) ;
- ports libres : `27017` (MongoDB), `5432` (PostgreSQL), `3000` (API), `3001` (API SQL), `5173` (front).

## Installation

### 1. Variables d'environnement

Copier les modèles et remplacer les valeurs factices par des secrets locaux robustes. **Ne jamais committer de fichier `.env`** (ils sont ignorés par `.gitignore`).

```bash
# racine : infrastructure Docker (MongoDB et PostgreSQL)
cp .env.example .env

# API principale
cp api/.env.example api/.env

# version SQL (voir api-sql/.env.example)
cp api-sql/.env.example api-sql/.env
```

Variables principales :

| Fichier | Variables |
|---|---|
| `.env` (racine) | `MONGO_ROOT_USER`, `MONGO_ROOT_PASSWORD`, `MONGO_APP_USER`, `MONGO_APP_PASSWORD`, `MONGO_TEST_USER`, `MONGO_TEST_PASSWORD`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `VITE_API_URL` (front, `http://localhost:3000/api/v1`) |
| `api/.env` | `NODE_ENV`, `PORT`, `CLIENT_URL`, `MONGO_URI`, `MONGO_URI_TEST`, `MONGO_URI_BENCH`, `JWT_SECRET`, `JWT_EXPIRES`, `BCRYPT_ROUNDS`, `ADMIN_*`, `DEMO_PASSWORD` |
| `api-sql/.env` | `DATABASE_URL`, `PORT` |

### 2. Dépendances

```bash
# front
npm install

# API principale
cd api && npm install
```

> Si le chemin du projet contient un caractère `&` (cas de certains dossiers Windows), les scripts natifs d'installation peuvent échouer : exécuter `npm install` depuis un lien/junction sans `&` pointant vers `api/`, ou depuis un chemin simple. Les scripts npm de l'API passent déjà par des chemins `node` explicites.

## Infrastructure Docker (MongoDB replica set + PostgreSQL)

```bash
docker compose up -d
docker compose ps
```

Le service `mongo` (`catalogue-mongo`, image `mongo:8`) est configuré par `docker/mongo-entrypoint.sh` :

1. génération d'un fichier `keyFile` interne au volume (`/data/keyfile`, permissions `400`) ;
2. amorçage sans authentification, initialisation du replica set `rs0` avec l'hôte `localhost:27017`, puis création des utilisateurs :
   - `root` (rôle `root` sur `admin`) ;
   - `catalogue_app` (rôle `readWrite` **uniquement** sur la base `catalogue`) ;
   - `catalogue_test` (rôle `readWrite` sur `catalogue_test` et `catalogue_bench`) ;
3. redémarrage définitif avec `--auth` et `--keyFile`.

Le service `postgres` (`catalogue-postgres`, image `postgres:17`) crée la base `catalogue_sql`.

Vérifier le replica set et l'authentification :

```bash
docker exec -it catalogue-mongo mongosh -u root -p <MONGO_ROOT_PASSWORD> --authenticationDatabase admin --eval "rs.status().set"
```

En cas de réinitialisation complète des volumes (destructif) :

```bash
docker compose down -v && docker compose up -d
```

## API principale (`api/`)

### Peuplement

```bash
cd api
npm run seed
```

Le seed est **destructif** (il vide `users`, `products`, `orders`, `reviews` de la base ciblée) et refuse de s'exécuter en production ou sur une base différente de `catalogue` (sauf `SEED_ALLOW_ANY_DB=true`). Il insère :

- 30 produits récupérés depuis DummyJSON ;
- 50 utilisateurs dont un administrateur `admin@catalogue.test` (mot de passe `ADMIN_PASSWORD`, par défaut `Admin123!`) ; les 49 comptes de démonstration partagent le mot de passe `DEMO_PASSWORD` (`User123!`) avec un hash bcrypt calculé une seule fois ;
- 300 avis (paires produit/utilisateur uniques, dates réparties sur 12 mois, `_id` ordonnés comme `createdAt`) ;
- 200 commandes sur 12 mois (statuts `pending`, `paid`, `shipped`).

Les index sont créés avant insertion (`Review.init()`) et vérifiables avec `getIndexes()`.

### Lancement

```bash
cd api
npm start      # production locale
npm run dev    # rechargement automatique (nodemon)
```

Vérification rapide : `GET http://localhost:3000/api/v1/health` renvoie `{ "status": "OK" }`.

### Tests et couverture

```bash
cd api
npm test              # Jest + Supertest sur catalogue_test (jamais la base de développement)
npm run test:coverage # rapport de couverture
```

Les tests utilisent `MONGO_URI_TEST` et l'utilisateur `catalogue_test` ; ils ne touchent jamais `catalogue`.

### Benchmark et mesures

```bash
cd api
npm run benchmark
node src/scripts/stats-compare.js
node src/scripts/bcrypt-timing.js
```

`npm run benchmark` travaille dans `catalogue_bench` : insertion de 50 000 produits par lots, `explain('executionStats')` avant/après l'index `{ category: 1, price: 1 }`, puis vérification de l'index `{ product: 1, _id: -1 }` des avis. Les sorties de référence sont dans `docs/mesures/`.

## Version SQL (`api-sql/`)

Voir `api-sql/README.md` et le rapport ; en résumé :

```bash
cd api-sql
npm install
npm run generate
npm run migrate
npm run seed
npm run start   # http://localhost:3001/api/v1/health
```

Prisma est épinglé en version 7 (`prisma@7`, `@prisma/client@7`, `@prisma/adapter-pg@7`). L'URL PostgreSQL est configurée dans `api-sql/.env` et lue par `prisma.config.ts`. Le port d'écoute est `3001`.

## Front-end React

```bash
# à la racine
npm run dev    # http://localhost:5173
npm test       # Vitest + React Testing Library
npm run build
```

Le front consomme l'API réelle via `VITE_API_URL` et `src/services/api.js` (jeton `Authorization: Bearer` ajouté automatiquement). Pages : catalogue filtrable (prix min/max, en stock, catégorie, recherche, pagination), fiche produit avec avis et pagination « Charger plus », favoris (`/favoris`), commandes (`/commandes`), inscription (`/register`), administration des produits (`/admin`) et statistiques (`/admin/stats`, réservée aux administrateurs). La collection Postman est dans `docs/collection-postman.json`.

## Sécurité et exploitation

### Injections NoSQL et expressions régulières

- `api/src/middlewares/sanitize.js`, placé après `express.json()` et avant les routes, rejette en `400` toute clé commençant par `$` ou contenant un point (`body`, `query`, `params`, récursivement).
- Les validations `express-validator` imposent `isString()` sur les champs sensibles et les valeurs sont converties avec `String()`.
- La recherche produit `q` est échappée avant construction de l'expression régulière.
- Une démonstration de la faille sur une branche non fusionnée `demo/nosql-injection` est consignée dans `docs/mesures/injection-demo.txt`.

### Mots de passe et secrets

- bcrypt avec 10 tours (`BCRYPT_ROUNDS=10`) : mesure 10/12/14 tours dans `docs/mesures/bcrypt-timing.txt` (10 tours ≈ 164 ms, 12 ≈ 815 ms, 14 ≈ 2,3 s sur la machine de mesure) ; 10 tours respecte l'exigence de la Partie 2 et offre le meilleur compromis mesuré.
- Le hash n'est jamais renvoyé par l'API (`select: false`, projections explicites, `$project` des statistiques sans `password`).
- Tous les secrets restent dans les `.env` locaux ignorés par Git ; seuls les `.env.example` sont versionnés.

### Moindre privilège MongoDB

L'API se connecte avec `catalogue_app` (`readWrite` sur `catalogue` uniquement). Preuve de refus sur les autres bases : `docs/mesures/least-privilege.txt`.

### Sauvegarde et restauration

MongoDB (sauvegarde logique dans le conteneur puis copie sur l'hôte) :

```bash
docker exec catalogue-mongo mongodump \
  --uri="mongodb://root:<MONGO_ROOT_PASSWORD>@localhost:27017/catalogue?authSource=admin" \
  --archive=/data/backup-catalogue.archive --gzip
docker cp catalogue-mongo:/data/backup-catalogue.archive ./backup-catalogue.archive

# Restauration (--drop remplace les collections existantes)
docker cp ./backup-catalogue.archive catalogue-mongo:/data/backup-catalogue.archive
docker exec catalogue-mongo mongorestore \
  --uri="mongodb://root:<MONGO_ROOT_PASSWORD>@localhost:27017/catalogue?authSource=admin" \
  --archive=/data/backup-catalogue.archive --gzip --drop
```

PostgreSQL :

```bash
docker exec catalogue-postgres pg_dump -U catalogue catalogue_sql > backup-catalogue_sql.sql
docker exec -i catalogue-postgres psql -U catalogue -d catalogue_sql < backup-catalogue_sql.sql
```

Automatisation possible via le Planificateur de tâches Windows / cron appelant ces commandes et archivant les fichiers hors du dépôt.

### Connexion chiffrée (TLS)

La configuration locale du TP écoute sur `localhost` sans TLS pour rester simple. En production :

- **MongoDB** : activer TLS sur `mongod` (`--tlsMode requireTLS --tlsCertificateKeyFile /etc/ssl/mongodb.pem --tlsCAFile /etc/ssl/ca.pem`) et utiliser une URI `mongodb://...?tls=true&tlsCAFile=...` (ou `mongodb+srv://` avec Atlas). Le `keyFile` interne reste réservé à l'authentification entre membres du replica set.
- **PostgreSQL** : activer `ssl=on` avec certificat/serveur et utiliser `?sslmode=require` (ou `verify-full`) dans `DATABASE_URL`.
- **API** : terminer HTTPS devant Express (reverse proxy type Nginx/Caddy) et ne jamais exposer le port `3000` en clair sur Internet.

### Rotation des secrets

- **`JWT_SECRET`** : générer un nouveau secret aléatoire long (`openssl rand -base64 48`), le placer dans `api/.env`, redémarrer l'API. Tous les jetons existants deviennent invalides ; les utilisateurs se reconnectent. Cette rotation doit être planifiée ou déclenchée en cas de suspicion de fuite.
- **Mot de passe MongoDB** : changer le mot de passe de l'utilisateur applicatif avec un compte administrateur :
  ```bash
  docker exec -it catalogue-mongo mongosh -u root -p <MONGO_ROOT_PASSWORD> --authenticationDatabase admin \
    --eval "db.getSiblingDB('catalogue').changeUserPassword('catalogue_app', '<NOUVEAU_MOT_DE_PASSE>')"
  ```
  Mettre ensuite à jour `MONGO_APP_PASSWORD` (`.env` racine pour la référence) et `MONGO_URI` (`api/.env`), puis redémarrer l'API. Pour un déploiement neuf, les variables Docker créent directement le nouvel utilisateur.
- **Mots de passe PostgreSQL / root** : même principe (mise à jour dans le service ou `ALTER USER`, puis `.env` et redémarrage). Ne jamais réutiliser un secret entre environnements.

## Structure du dépôt

```text
.
├── api/                  API principale Express/Mongoose
│   ├── src/{config,models,controllers,routes,middlewares,scripts,utils}
│   └── tests/            Jest + Supertest
├── api-sql/              Version PostgreSQL + Prisma 7
├── docker/               Entrypoint MongoDB (replica set + auth)
├── docs/                 Énoncés, plan, décisions, rapport, mesures
├── src/                  Front React (Vite)
├── docker-compose.yml    MongoDB + PostgreSQL
└── .env.example          Variables d'infrastructure
```

## Documents utiles

- `docs/RAPPORT.md` — rapport final (3 pages maximum) ;
- `docs/PLAN.md` — plan détaillé et suivi des exercices ;
- `docs/DECISIONS.md` — choix et hypothèses ;
- `docs/PROGRESS.md` — avancement vérifié ;
- `docs/mesures/` — sorties brutes des commandes (tests, benchmark, N+1, bcrypt, moindre privilège, couverture).
