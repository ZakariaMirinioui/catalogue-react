# Guide du TP — Catalogue Produits avec React

Ce guide explique **ce qui a été fait dans chaque exercice**, **où se trouve le code**, et **les idées clés** à connaître pour répondre au prof.

## Lancer le projet

```bash
npm install      # installe les dépendances
npm run dev      # lance le serveur de dev (http://localhost:5173)
npm test         # lance les tests Vitest
npm run build    # build de production
```

Connexion simulée : n'importe quel nom d'utilisateur + mot de passe **`admin`**.

---

## Structure des dossiers

```
src/
├── main.jsx            point d'entrée : monte React + Router + Providers
├── App.jsx             définition des routes (lazy + Suspense)
├── index.css           styles
├── services/api.js     appels à l'API DummyJSON (fetch)
├── context/            CartContext (panier) + AuthContext (connexion simulée)
├── components/         Navbar, ProductCard, ErrorBoundary, ProtectedRoute, Status
├── pages/              Home, Products, ProductDetails, Cart, Login, Admin, NotFound
└── __tests__/          tests Vitest + React Testing Library
```

**Pourquoi cette organisation ?** On sépare les *pages* (une par route), les *composants réutilisables*, les *contextes* (état global) et les *services* (accès réseau). Chaque dossier a une seule responsabilité → code lisible et testable.

---

## Exercice 1 — Création du projet avec Vite

- **Vite** = outil de build/dev moderne. Il sert les fichiers en modules ES natifs (démarrage quasi instantané) et fait le build avec Rollup.
- Fichiers clés : `package.json` (dépendances + scripts), `vite.config.js` (plugin React + config des tests), `index.html` (contient `<div id="root">` et charge `src/main.jsx`).
- **React Router** installé via `react-router-dom`.

**Questions possibles :**
- *Pourquoi Vite plutôt que Create React App ?* Plus rapide (pas de bundling en dev, HMR instantané), CRA est déprécié.
- *Rôle de `main.jsx` ?* Il crée la racine avec `ReactDOM.createRoot(...)` et y rend `<App />` entouré des providers.

---

## Exercice 2 — Routage (React Router)

Code : `src/App.jsx` et `src/main.jsx`.

- `BrowserRouter` (dans `main.jsx`) active le routage via l'API History du navigateur → pas de rechargement de page (SPA).
- `<Routes>` + `<Route path=... element=... />` associent une URL à un composant.
- Route dynamique : `/produits/:id` → `:id` est un **paramètre**.
- Route `*` = *catch-all* → page 404 (`NotFound`).
- `NavLink` (dans `Navbar`) = `Link` qui sait si la route est active (classe `active`).

| Route | Page |
|---|---|
| `/` | Home |
| `/produits` | Products |
| `/produits/:id` | ProductDetails |
| `/panier` | Cart |
| `/login` | Login |
| `/admin` | Admin (protégée) |
| `*` | NotFound |

**Questions possibles :**
- *Différence `<a>` vs `<Link>` ?* `<a>` recharge toute la page ; `<Link>` change l'URL côté client sans rechargement.
- *Pourquoi `*` en dernier ?* React Router v6 choisit la route la plus spécifique ; `*` ne correspond qu'à ce qui n'a pas matché.

---

## Exercice 3 — Consommation de l'API (liste des produits)

Code : `src/services/api.js` + `src/pages/Products.jsx` + `src/components/ProductCard.jsx`.

**Points clés :**
1. `fetch` + `async/await` dans `api.js`. On vérifie `response.ok` : **`fetch` ne rejette PAS la promesse sur une erreur HTTP (404, 500)**, seulement sur une erreur réseau. C'est pour ça qu'on lance nous-mêmes `throw new Error(...)`.
2. L'API renvoie `{ products: [...] }` → on retourne `data.products`.
3. Dans le composant : 3 états → `products`, `loading`, `error` (`useState`).
4. L'appel se fait dans `useEffect(..., [])` : il s'exécute **une seule fois au montage**.
5. `useEffect` ne peut pas être `async` directement → on déclare une fonction `async load()` à l'intérieur et on l'appelle.
6. `try / catch / finally` : `catch` gère l'erreur, `finally` coupe le chargement dans tous les cas.
7. Affichage conditionnel : `if (loading) ...`, `if (error) ...`, sinon la grille de cartes (`products.map`) avec `key={p.id}`.
8. Variable `ignore` + fonction de nettoyage du `useEffect` : évite de modifier l'état d'un composant déjà démonté (fuite / warning).

**Questions possibles :**
- *Pourquoi `key` dans un `map` ?* Aide React à identifier chaque élément pour mettre à jour le DOM efficacement.
- *Pourquoi le tableau de dépendances `[]` ?* Pour que l'effet ne s'exécute qu'au premier rendu.

---

## Exercice 4 — Page de détails (`useParams`)

Code : `src/pages/ProductDetails.jsx`.

- `const { id } = useParams()` lit le `:id` de l'URL `/produits/1`.
- `useEffect(..., [id])` : le tableau de dépendances contient `id` → si on passe d'un produit à un autre, la requête est relancée.
- Appel : `GET https://dummyjson.com/products/:id`.
- Affiche : titre, image, description, prix, catégorie, note (`rating`), bouton « Ajouter au panier » (utilise `addToCart` du contexte).
- Même schéma loading/error que l'exercice 3.

**Question possible :** *Que renvoie `useParams` ?* Un objet avec les paramètres de la route, **toujours des chaînes** (`"1"` et non `1`).

---

## Exercice 5 — Panier global (Context API)

Code : `src/context/CartContext.jsx`, `src/pages/Cart.jsx`.

**Pourquoi Context ?** Le panier doit être accessible depuis plusieurs endroits (Navbar pour le compteur, cartes produit, détails, page panier). Sans Context il faudrait passer les props de parent en enfant (*prop drilling*).

**Comment ça marche :**
1. `createContext()` crée le contexte.
2. `CartProvider` détient l'état et le fournit via `<CartContext.Provider value={...}>`. Il enveloppe l'app dans `main.jsx`.
3. Hook perso `useCart()` = `useContext(CartContext)` (avec une erreur claire si utilisé hors du provider).
4. L'état est géré avec **`useReducer`** : toutes les actions (`ADD`, `REMOVE`, `UPDATE_QUANTITY`, `CLEAR`) sont dans une fonction pure `cartReducer(state, action)`. C'est pratique car plusieurs actions modifient la même structure, et c'est facile à tester.
5. **Immutabilité** : on ne modifie jamais le state, on renvoie un nouveau tableau (`map`, `filter`, spread).
6. Valeurs calculées : `totalItems` = somme des quantités ; `totalPrice` = somme de `prix × quantité` (avec `reduce`).
7. `useMemo` : évite de recréer l'objet `value` à chaque rendu → moins de re-rendus inutiles des consommateurs.

Fonctionnalités : ajouter (incrémente si déjà présent), supprimer, modifier la quantité (si < 1 → suppression), total articles, montant total.

**Questions possibles :**
- *Context vs Redux ?* Context suffit pour un état simple et peu fréquent ; Redux apporte devtools, middleware, etc. pour les gros projets.
- *Inconvénient de Context ?* Tous les consommateurs se re-rendent quand la valeur change.

---

## Exercice 6 — Gestion des erreurs

1. **État de chargement** : composant `Loader` (`src/components/Status.jsx`), affiché pendant le fetch.
2. **État d'erreur API** : `try/catch` + `ErrorMessage`.
3. **Error Boundary** (`src/components/ErrorBoundary.jsx`) :
   - C'est obligatoirement un **composant de classe** (pas d'équivalent en hook).
   - `static getDerivedStateFromError(error)` → met `hasError: true` pour afficher l'UI de secours.
   - `componentDidCatch(error, info)` → pour logger l'erreur.
   - Il enveloppe toute l'app dans `main.jsx`.

**Question piège classique :** *Que n'intercepte PAS un Error Boundary ?*
- les erreurs dans les **event handlers**,
- le code **asynchrone** (`fetch`, `setTimeout`) → d'où le `try/catch`,
- le rendu côté serveur,
- les erreurs dans l'Error Boundary lui-même.

Il intercepte uniquement les erreurs **pendant le rendu**, dans les méthodes de cycle de vie et les constructeurs des composants enfants.

---

## Exercice 7 — Bonus

### a) Route protégée
Code : `src/components/ProtectedRoute.jsx`, `src/context/AuthContext.jsx`, `src/pages/Login.jsx`.

- `AuthContext` gère un `user` (simulé : mot de passe `admin`). Aucun vrai serveur, comme demandé (« authentification simulée »).
- `ProtectedRoute` : si non connecté → `<Navigate to="/login" replace state={{ from: location }} />`.
- Dans `App.jsx` : `<Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />`.
- Après connexion, `Login` lit `location.state.from` et redirige vers la page demandée (`navigate(from, { replace: true })`).
- `replace` évite que le bouton « retour » ramène sur la page de redirection.

### b) React.lazy et Suspense
Code : `src/App.jsx`.

- `const Products = lazy(() => import('./pages/Products.jsx'))` : le composant est chargé **à la demande** (*code splitting*).
- `<Suspense fallback={<Loader />}>` affiche un contenu de remplacement pendant le téléchargement du chunk.
- Preuve : lors de `npm run build`, Vite génère un fichier JS séparé par page (`Cart-xxxx.js`, `Products-xxxx.js`…). Résultat : **bundle initial plus léger → chargement initial plus rapide**.
- `Home` n'est pas en lazy car c'est la page d'entrée (on la veut immédiatement).

### c) Tests (Vitest + React Testing Library)
Dossier : `src/__tests__/`. Config dans `vite.config.js` (`environment: 'jsdom'`, `setupFiles`) ; `src/setupTests.js` ajoute les matchers `toBeInTheDocument()` etc.

| Fichier | Type | Ce qu'il vérifie |
|---|---|---|
| `cartReducer.test.js` | **Unitaire** | ajout, incrément, modification, suppression (fonction pure) |
| `Cart.test.jsx` | **Intégration** | Provider + page Cart : ajout, quantité, total, suppression |
| `ErrorBoundary.test.jsx` | Composant | l'UI de secours s'affiche quand un enfant plante |
| `Routes.test.jsx` | Intégration | accueil, redirection `/admin`→`/login`, page 404 |

- **Unitaire** = on teste une petite unité isolée (le reducer). **Intégration** = plusieurs morceaux ensemble (Provider + composant + interactions).
- `MemoryRouter` remplace `BrowserRouter` dans les tests (pas de vrai navigateur).
- RTL teste **comportement visible par l'utilisateur** (`getByText`, `getByRole`), pas l'implémentation interne.
- `userEvent` simule de vraies interactions (clic).
- Les avertissements « React Router Future Flag » dans la console sont normaux (annonce de la v7), ils ne sont pas des erreurs.

---

## Résumé des concepts à retenir

| Concept | Où | En une phrase |
|---|---|---|
| Vite | config | outil de build/dev rapide |
| SPA / React Router | `App.jsx` | navigation sans rechargement |
| `useState` / `useEffect` | Products, ProductDetails | état local + effets de bord (fetch) |
| `fetch` + `async/await` | `api.js` | requêtes HTTP, vérifier `response.ok` |
| `useParams` | ProductDetails | lire les paramètres d'URL |
| Context API + `useReducer` | CartContext | état global sans prop drilling |
| Error Boundary | `ErrorBoundary.jsx` | attrape les erreurs de **rendu** (classe) |
| Route protégée | `ProtectedRoute.jsx` | redirige si non authentifié |
| `lazy` + `Suspense` | `App.jsx` | code splitting, chargement à la demande |
| Vitest + RTL | `__tests__/` | tests unitaires et d'intégration |

## API utilisée (DummyJSON)

- Liste : `https://dummyjson.com/products?limit=30` (le TP indique `/products` ; j'ajoute `limit=30` pour rendre le nombre de produits explicite et facile à modifier)
- Détail : `https://dummyjson.com/products/1`
