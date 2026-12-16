# Guide d'utilisation — Catalogue produits (Parties 2 et 3)

## Prérequis

- **Node.js** v20+ installé (vérifier avec `node -v`)
- **Docker Desktop** en cours d'exécution (sur Windows)
- **Ports libres** : 27017 (MongoDB), 5432 (PostgreSQL), 3000 (API), 3001 (API SQL), 5173 (Front)
- **Git** pour la gestion des versions

## Installation

1. Cloner le dépôt :
   ```powershell
   git clone <url-du-dépôt>
   cd catalogue-react
   ```

2. Configurer les variables d'environnement :
   ```powershell
   # Racine du projet
   cp .env.example .env

   # API principale
   cp api/.env.example api/.env

   # API SQL
   cp api-sql/.env.example api-sql/.env
   ```

3. Installer les dépendances :
   ```powershell
   # Racine du projet (front)
   npm install

   # API principale
   cd api && npm install && cd ..

   # API SQL
   cd api-sql && npm install && cd ..
   ```

4. **Important** : les `.env` contiennent les valeurs locales (mots de passe, secret JWT) et ne sont jamais versionnés. Seuls les `.env.example` (noms de variables, sans secret) le sont.

## Démarrage quotidien

Ouvrez **trois terminaux** dans le dossier du projet et lancez un service par terminal (aucun script nécessaire) :

### 1. Démarrer les conteneurs Docker (une seule fois au démarrage)
```powershell
docker compose up -d
```
Cela démarre :
- **MongoDB** en replica set `rs0` avec authentification (base `catalogue`, utilisateur `catalogue_app`)
- **PostgreSQL** (service `postgres`, base `catalogue_sql`)

### 2. Vérifier que les bases sont prêtes
- MongoDB : `docker exec catalogue-mongo mongosh -u root -p <MDP> --authenticationDatabase admin --eval "rs.status()"`
- PostgreSQL : `docker exec catalogue-postgres pg_isready -U catalogue_user`

### 3. Lancer l'API principale (port 3000)
```powershell
cd api
npm start
# ou : npm run dev (avec nodemon)
```

### 4. Lancer l'API SQL (port 3001)
```powershell
cd api-sql
npm run start
# L'API répond sur http://localhost:3001/api/v1/health
```

### 5. Lancer le front (port 5173)
```powershell
# depuis la racine du projet
npm run dev
# L'interface est disponible sur http://localhost:5173
```

### 6. Lancer les tests API
```powershell
cd api
npm test
# 36 tests Jest/Supertest, base catalogue_test
```

### 7. Lancer les tests front
```powershell
# depuis la racine du projet
npm test
# 19 tests Vitest, 7 fichiers
```

### 8. Générer la build de production
```powershell
npm run build
# Produit les fichiers dans dist/ (176 ko gzip)
```

## Arrêt des services

- Dans chaque terminal : **Ctrl+C** (méthode recommandée).
- Si un port reste occupé, tuez le processus (voir « Problèmes fréquents »).
- Pour arrêter les conteneurs (les données sont conservées) :
```powershell
docker compose stop
```

## Comptes de démo

| Compte | Email | Mot de passe | Rôle |
|--------|-------|-------------|------|
| Administrateur | admin@catalogue.test | Admin123! | admin |
| Utilisateur démo | user01@catalogue.test | User123! | user |
| Compte de seeded | 49 autres users | User123! (même hash bcrypt) | user |

**Note** : Le seed crée 50 utilisateurs au total. Les 49 users de démo partagent le même hash bcrypt (mot de passe `User123!`) ; l'administrateur a le sien (`Admin123!`).

## Checklist de tests manuels

| Action | Utilisateur attendu | Résultat attendu |
|--------|-------------------|-----------------|
| **Inscription** | `user01@catalogue.test / User123!` | Compte créé, connexion automatique, redirection vers `/produits` |
| **Connexion** | `admin@catalogue.test / Admin123!` | Jeton stocké en `localStorage`, accès aux routes admin |
| **Connexion utilisateur** | `user01@catalogue.test / User123!` | Jeton stocké, accès aux routes utilisateur |
| **Mot de passe incorrect** | N'importe quel compte + mauvais mot de passe | Message d'erreur visible en `/login`, pas de boucle de reload |
| **Recherche de produits** | Connecté ou non | `q="phone"` trouve "iPhone", "Telephone", etc. (chaque caractère échappé) |
| **Filtres par catégorie** | Connecté | La liste déroulante catégorie filtre les produits |
| **Filtres prix min/max** | Connecté | Les produits hors plages sont cachés |
| **Stock en seulement** | Connecte | Uniquement les produits avec `stock > 0` s'affichent |
| **Page produit** | Connecté | Affiche fiche, note moyenne, avis, cœur favori |
| **Soumission d'avis** | Connecté | 201, avis ajouté, `ratingCount` incrémenté |
| **Avis duplicat** | Connecté | 409 `« Vous avez déjà noté ce produit »`, pas de doublon en base |
| **Soumission avis sans token** | Non connecté | Redirection vers `/login` (state.from préservée) |
| **Cœur favori (ajout)** | Connecté | 200, `$addToSet` pas de doublon, cœur devient actif |
| **Cœur favori (retrait)** | Connecté | 204, `$pull` retire sans erreur si absent |
| **Favoris /favoris** | Connecté | Liste des produits favoris, protégée par auth |
| **Commander (stock suffisant)** | Connecté | 201, stock décrémenté, redirection vers `/commandes` |
| **Commander (stock insuffisant)** | Connecté | 400 `« Stock insuffisant pour ... »`, aucune commande créée |
| **Mes commandes** | Connecté (user) | Liste uniquement ses commandes |
| **Mes commandes** | Connecté (admin) | Toutes les commandes |
| **Admin → CRUD produits** | Admin seulement | Créer, modifier, supprimer les produits |
| **Admin → /admin/stats** | Admin seulement | Trois tableaux : top clients, CA par catégorie, CA mensuel |
| **Admin → /admin/stats (user)** | User | Message « Accès refusé : statistiques réservées aux administrateurs » |
| **Token expiré** | Connecté puis expiration | Déconnexion automatique, redirection vers `/login` |

## Problèmes fréquents

| Problème | Solution |
|----------|----------|
| **Docker non démarré** | Lancer Docker Desktop, puis `docker compose up -d` |
| **Port 3000 déjà utilisé** | Trouver le processus : `netstat -ano | findstr :3000`, puis `taskkill /F /PID <pid>` (ou modifier le port dans `api/.env`) |
| **Replica set non initialisé** | `docker exec catalogue-mongo mongosh --eval "rs.initiate()"` |
| **Seed refusé sur la base de dev** | Ne lance `npm run seed` que sur `MONGO_URI_TEST` ou avec `SEED_ALLOW_ANY_DB=true` |
| **Erreur TLS/self-signed** | Accepter le certificat ou utiliser `NO_TLS=1` (déconseillé en production) |
| **401 non géré** | Vérifier que le jeton est bien en `localStorage` sous la clé `catalogue_token` |
| **Erreur "busy is not defined"** | Vérifier que `ProductCard.jsx` déclare `const [busy, setBusy] = useState(false)` |

## Comprendre le code — fichiers par feature

### Catalogue (produits)
`src/pages/Products.jsx` → `src/components/ProductCard.jsx` → `src/services/api.js` list →
`api/src/controllers/productController.js` → `api/src/models/Product.js` →
routes `api/src/routes/productRoutes.js` → middlewares `sanitize.js`/`auth.js` → modèle

### Avis
`src/pages/ProductDetails.jsx` → `src/services/api.js` reviews →
`api/src/controllers/reviewController.js` → `api/src/models/Review.js` →
routes `api/src/routes/reviewRoutes.js` → modèle User (référence)

### Favoris
`src/pages/Favorites.jsx` → `AuthContext.toggleFavorite` →
`api/src/services/api.js` add/remove →
`api/src/controllers/favoriteController.js` → routes `favoriteRoutes.js` →
`api/src/models/User.js` (champ `favorites: [ObjectId]`)

### Commandes
`src/pages/Cart.jsx` → `api/src/services/api.js` createOrder →
`api/src/controllers/orderController.js` → `api/src/models/Order.js` + `OrderItemSchema` →
routes `api/src/routes/orderRoutes.js`

### Stats admin
`src/pages/AdminStats.jsx` → `api/src/services/api.js` stats →
`api/src/controllers/statsController.js` → `api/src/models/Order.js` (agrégation)

### Authentification
`src/context/AuthContext.jsx` (état global + événement `auth:unauthorized`) →
`src/services/api.js` login/getMe →
`api/src/middlewares/auth.js` → `api/src/models/User.js` (JWT + bcrypt)

### API SQL (PostgreSQL + Prisma 7)
`api-sql/src/index.ts` → `api-sql/prisma/schema.prisma` →
routes et cursors, `$transaction`, `groupBy`, `$queryRaw`

## 10 questions probables du professeur avec réponses courtes

1. ** Pourquoi MongoDB et pas PostgreSQL pour le catalogue principal ?**  
   MongoDB stocke les produits, catégories et avis en documents indépendants, avec un schéma flexible. Les lectures orientées produit se font sans jointure coûteuse. Les opérations ACID (création commande + décrément stock) sont garanties par des transactions `withTransaction()` sur replica set MongoDB 4+. PostgreSQL apporte des migrations typées (Prisma) et des jointures SQL, mais le prototype montre des performances comparables sur 50 000 lignes avec un léger avantage client à Prisma pour l'agrégation, tandis que MongoDB est plus souple pour l'évolution du schéma.

2. ** Pourquoi l'index `{ category: 1, price: 1 }` et pas seulement `{ category: 1 }` ?**  
   L'index composé permet au moteur de recherche de filtrer par catégorie ET de borner le prix en une seule passe indexée, évitant le tri en mémoire (SORT) et le COLLSCAN total. Sans cet index, la requête « catégorie electronics, prix 100-800, tri prix » examine 50 000 documents au lieu de 1 749.

3. ** Pourquoi la recherche `q` utilise `.*q.*` et pas un préfixe `^` ?**  
   Avec le motif `.*q.*` (caractères échappés par `escapeRegex`), la recherche trouve « phone » dans « iPhone » ; un préfixe ancré ne trouverait que les titres commençant par la requête. Le coût est un parcours complet des documents filtrés, acceptable à cette échelle ; un index `$text` serait la solution pour de gros volumes (bonus ex. 32).

4. ** Pourquoi le curseur (`nextCursor`) et non `skip()` pour paginer les avis ?**  
   Le curseur se souvient de l'`_id` du dernier document affiché et demande « donne-moi les suivants qui sont _id plus petit que ça ». Cela coûte O(1) quel que soit la profondeur de la page. `skip()` quant à lui parcourt et jette les N premiers documents ; sur de gros volumes, la page 10 avec `skip(9*10)` devient coûteuse et instable si des avis sont insérés entre deux pages.

5. ** Pourquoi les transactions `POST /orders` utilisent-elles `withTransaction()` et pas `Promise.all` ?**  
   La transaction MongoDB doit s'exécuter dans une seule session `withTransaction()`. `findOneAndUpdate` sur chaque produit doit être séquentiel au sein de cette session pour que le filtre `$gte` sur le stock fonctionne correctement et que l'annulation (rollback) soit propre en cas d'échec sur un des produits.

6. ** Pourquoi bcrypt 10 tours et pas 12 ou 14 ?**  
   Mesures sur la machine du TP : 10 tours ≈ 164 ms, 12 tours ≈ 815 ms, 14 tours ≈ 2,3 s. Le choix 10 tours respecte l'exigence de la Partie 2 et offre le meilleur compromis latence/cout ; 12 tours pourrait être envisagé en production si le budget CPU le permet.

7. ** Pourquoi l'index unique `{ product: 1, user: 1 }` sur Review et non un simple test `findOne` dans le code ?**  
   L'index unique au niveau de la base de données garantit l'unicité à la racine, même en cas de requêtes concurrentes ou de réimplémentation future. Un simple test `findOne` dans le contrôleur ne préviendrait pas les doublons insérés directement via mongosh ou un autre client.

8. ** Pourquoi le middleware `sanitize` rejette-t-il les clés contenant `[` ou `]` ?**  
   Ces caractères peuvent former des expressions d'accésMongoDB implicites (ex. `price[$gt]=1` peut être interprété par certains parseurs comme `{ price: { $gt: 1 } }`). Le rejet récursif de `[` et `]` dans `body`, `query` et `params` empêche toute injection NoSQL potentielle.

9. ** Pourquoi le champ `name` et non `username` dans le schéma User ?**  
   L'énoncé de la Partie 2 décrit explicitement le champ « nom » (French) ; `name` est cohérent avec les autres champs anglais (`email`, `password`, `role`) tout en correspondant au vocabulaire de l'énoncé. Le front utilise `user.name` à l'affichage.

10. ** Pourquoi la couverture de test n'est-elle pas de 100 % ?**  
    Les zones non couvertes (branches d'erreur 500/404 de `errorHandler.js`, `notFound.js`, `db.js` connexion impossible) correspondent à des chemins d'exécution difficiles à simuler en test (défaillance de connexion à la base, erreurs système) et qui ne sont pas critiques pour le fonctionnement métier. Toutes les routes, codes d'état et scénarios utilisateur sont couverts par au moins un test.

## 5 petites modifications à pratiquer

1. **Changer le mot de passe admin** : modifier `ADMIN_PASSWORD` dans `api/.env` puis relancer l'API. Les 49 users démo réutilisent ce même hash bcrypt.
2. **Ajouter une catégorie de produit** : ajouter une ligne dans la liste des catégories possibles dans `api/src/models/Product.js`, puis réseeder si besoin.
3. **Modifier le délai de validité du JWT** : changer `JWT_EXPIRES` dans `api/.env` (ex. `8h`, `7d`) et redémarrer l'API.
4. **Changer la limite par défaut de produits par page** : modifier `limit: 12` dans `src/pages/Products.jsx`, `api/src/controllers/productController.js` et `api-sql/src/index.ts`.
5. **Activer la recherche plein texte** (bonus) : ajouter un index `text` sur `Product.title` et `Product.description`, puis utiliser `$text` dans une requête de recherche.

## Commandes de vérification rapide

```bat
:: conteneurs MongoDB + PostgreSQL
docker compose ps

:: API 3000, API SQL 3001, front 5173 (doit répondre)
curl http://localhost:3000/api/v1/health
curl http://localhost:3001/api/v1/health
curl http://localhost:5173
```

```bat
:: tests API
cd api
npm test

:: tests front + build (depuis la racine)
cd ..
npm test
npm run build
```