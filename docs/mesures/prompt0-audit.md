# Audit Prompt 0 — 2026-12-16 (aucun code fonctionnel écrit)

Commandes réellement exécutées ; sorties brutes dans ce dossier :
`prompt0-front-tests.txt`, `prompt0-front-build.txt`, `prompt0-versions.txt`.

## 1. Arborescence et nature du projet (ce dépôt : `catalogue-react`)

- Racine : `.git/`, `.vscode/`, `dist/`, `node_modules/`, `src/`, `.gitignore`, `guide.md`, `index.html`, `package.json`, `package-lock.json`, `vite.config.js`.
- `src/` : `main.jsx`, `App.jsx`, `index.css`, `setupTests.js`, `services/api.js`, `context/` (Cart/Auth), `components/` (Navbar, ProductCard, ErrorBoundary, ProtectedRoute, Status), `pages/` (Home, Products, ProductDetails, Cart, Login, Admin, NotFound), `__tests__/` (4 fichiers).
- **Type : ESM** (`"type": "module"` dans `package.json`), **JavaScript/JSX, pas de TypeScript**. Build Vite ; aucun backend dans ce dépôt.
- Git : branche `master`, remote `origin` = `github.com/ZakariaMirinioui/catalogue-react`, 4 commits (`03146c7` init Vite → `5837d09`). Fichiers non committés au démarrage : `src/pages/Cart.jsx`, `src/pages/ProductDetails.jsx` (diff = devise `$`→`Dh` + bug `aria-label` « Dh{title} » ligne 31 de Cart.jsx) — **non touchés au Prompt 0** (voir D5).

## 2. Versions (installées, `npm ls --depth=0` — détail dans `prompt0-versions.txt`)

- Runtime : Node **v26.15.0**, npm **11.21.3**. Aucun `engines` ni `.nvmrc` dans `package.json` → version Node non épinglée.
- Déclarées → installées : react `^18.3.1` → 18.3.1 ; react-dom 18.3.1 ; react-router-dom `^6.28.0` → **6.30.6** ; vite `^5.4.11` → **5.4.21** ; vitest `^2.1.8` → **2.1.9** ; @vitejs/plugin-react `^4.3.4` → 4.7.0 ; jsdom 25.0.1 ; @testing-library/react 16.3.3 ; jest-dom 6.9.1 ; user-event 14.6.8.
- Scripts : `dev`/`build`/`preview` via `node node_modules/vite/bin/vite.js` ; `test` via `node node_modules/vitest/vitest.mjs run`.
- **Express / Mongoose / Jest / Prisma : absents** (aucune dépendance, confirmés par `npm ls` et par recherche `express|mongoose|mongodb|prisma|process.env` dans le code : 0 occurrence hors `guide.md`).

## 3. Front existant — détails utiles pour la Partie 3

- `src/services/api.js` : `BASE_URL = 'https://dummyjson.com'` **codée en dur** (ligne 2) ; `getProducts()` → `GET /products?limit=30` ; `getProductById(id)` ; vérifie `response.ok`. Aucun token, aucun header d'auth, aucun traitement 401/409 → tout le branchement API Partie 3 (ex. 30) reste à faire ici.
- Auth **simulée** : `src/context/AuthContext.jsx` accepte tout username si mot de passe = `admin` ; `user = { username }`. Aucun rôle admin/utilisateur.
- Routes (`src/App.jsx`) : `/`, `/produits`, `/produits/:id`, `/panier`, `/login`, `/admin` (protégée si connecté, sans rôle), `*` → 404. Pages lazy sauf Home/Narbar.
- `Products.jsx` : aucun param de recherche/filtre/pagination (chargement unique, états loading/error présents, pas d'état vide explicite).
- Incohérence devise préexistante : `ProductCard.jsx:15` et total panier `Cart.jsx:56` affichent `$`, alors que le diff non committé passe détails/panier en `Dh`.
- Middlewares/tests API : **aucun** (pas d'API). Tests front : voir §5.

## 4. Variables d'environnement / secrets / infra

- **Aucun** fichier `.env`, `.env.example`, `docker-compose.yml`, `README.md` (il y a `guide.md`, guide de la Partie 1), ni `docs/`, ni PDF dans ce dépôt.
- `.gitignore` initial : `node_modules`, `dist` seulement (pas `.env`) → corrigé au Prompt 0 (ajout de `.env`), `.env.example` restera committable.
- Historique git passé au `git log --name-only` : aucun fichier `.env`/secret dans les 4 commits (seuls les fichiers du §1).
- Docker CLI **29.5.3** installé, mais démon **éteint** : `docker info` → échec de connexion au pipe `dockerDesktopLinuxEngine` (« Docker Desktop not running »). MongoDB local/Docker/Atlas : **indéterminable depuis ce dépôt** (aucune config).

## 5. Tests front existants — résultats réels (`prompt0-front-tests.txt`)

- Commande : `npm test` (Vitest 2.1.9, jsdom, `setupTests.js`).
- **Résultat : 4 fichiers passés, 11 tests passés** (`cartReducer` 4, `ErrorBoundary` 1, `Routes` 3, `Cart` 3) ; warnings React Router Future Flags (v7) non bloquants ; durée totale ~3,9–4,7 s selon les deux runs.
- Build : `npm run build` OK — 50 modules transformés, chunks par page (lazy), `index` 171,03 kB (gzip 55,90 kB), ~1,6 s (`prompt0-front-build.txt`).
- Aucun script Jest/coverage côté front.

## 6. Partie 2 face à son énoncé — MANQUANT/BRISÉ dans ce dépôt (à ne pas corriger au Prompt 0)

Recherche effectuée : ce dépôt + dossiers voisins `..\catalogue-produits` et `..\catalogue-react - Copy` (fronts aussi, sans API) + recherche récursive de `*.pdf` sous `TPs & TDs\` (**0 PDF trouvé**) + `git ls-files`/`git log` de ce dépôt.

| Élément Partie 2 attendu (d'après le guide) | État dans ce dépôt |
|---|---|
| API Express + MongoDB/Mongoose (modèles Product/User/Order…, champs dont items de commande) | **Absent** — aucune dépendance ni dossier API |
| Endpoints users/products/orders/auth, middlewares, codes HTTP | **Absent** — seul consommateur : DummyJSON public |
| Seed script, tests API (Jest/Supertest) | **Absent** |
| `.env` / config Mongo (local, Docker ou Atlas) | **Absent** — ni fichier ni variable référencée |
| `docs/partie2.pdf` (énoncé de contrôle) | **Absent** — contrôle ligne-à-ligne impossible |

Conclusion d'audit : le dépôt audité est **la Partie 1 front seule**. L'affirmation « Partie 2 déjà faite » n'est pas vérifiable ici ; soit l'API vit dans un autre repo/chemin (à indiquer), soit elle est à (re)créer au Prompt 1. Dans les deux cas, Promise 0 s'arrête là : **aucun correctif, aucun code fonctionnel** (consigne du Prompt 0 + D1).

## 7. Hors périmètre vérifié

- Dossiers voisins non modifiés (lecture seule). `dist/` régénéré par le build de vérification (ignoré par git).
