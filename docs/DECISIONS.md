# DECISIONS.md — Lectures simplifiées et ambiguïtés (Partie 3)

Format : décision → pourquoi → quand la réviser. Une ligne par décision, datée.

## D1 — 2026-12-16 — PDFs et API Partie 2 absents de ce dépôt (bloquant Prompt 1)

- **Constat (commandes réelles, `docs/mesures/prompt0-audit.md`)** : ni `docs/partie2.pdf` ni `docs/partie3.pdf` dans ce dépôt, ni aucun PDF sous `TPs & TDs\` (recherche récursive) ; les dossiers voisins `catalogue-produits` et `catalogue-react - Copy` sont aussi des fronts sans API ; aucune dépendance Express/Mongoose/Jest/Prisma dans ce repo.
- **Lecture simplifiée adoptée (à la demande de l'utilisateur : « considérer Partie 1 et 2 prêtes »)** : ce dépôt est traité comme la Partie 1 front. La Partie 2 API est **supposée exister ailleurs** et devra être localisée (chemin/repo à confirmer par l'utilisateur) avant d'implémenter les ex. 20–28 ; à défaut, le Prompt 1 devra créer/restaurer l'API — décision à prendre explicitement, pas par défaut.
- **À faire par l'utilisateur (5 min du guide)** : créer `docs/`, y copier `partie2.pdf` + `partie3.pdf`, committer, démarrer Docker Desktop.
- **Révision** : dès réception des PDF, relire `docs/PLAN.md` ligne par ligne contre les énoncés (routes/codes/noms exacts) et corriger les mentions « à confirmer ».

## D2 — 2026-12-16 — Revenus statistiques : `paid` + `shipped` (Prompt 3 du guide)

- Toutes les statistiques de chiffre d'affaires (ex. 26) utilisent les commandes `paid` et `shipped`.
- Raison : lecture imposée par le guide Prompt 3 ; à reconfirmer contre `partie3.pdf`.

## D3 — 2026-12-16 — `monthly-revenue` : paramètre `year` optionnel validé

- Si l'énoncé ne précise pas, adopter : année optionnelle, validée (entier plausible), mois manquants = 0 ou absents selon l'énoncé — à trancher à la lecture du PDF.

## D4 — 2026-12-16 — bcrypt : le passage 10 → 12 (si retenu) ne concerne que les nouveaux comptes

- La Partie 2 exigeait 10 rounds ; le guide Prompt 4 demande de mesurer 10/12/14 et de justifier. Décision provisoire : ne changer le nombre de rounds que pour les **nouveaux** comptes (les anciens hashes restent vérifiables car bcrypt stocke le coût dans le hash). À confirmer contre `partie3.pdf` ex. 28.

## D5 — 2026-12-16 — Modifications non committées préexistantes (non touchées au Prompt 0)

- `src/pages/Cart.jsx` + `src/pages/ProductDetails.jsx` : devise `$` → `Dh` non committée au démarrage, avec un bug introduit (`aria-label` « Dh{item.title} » dans `Cart.jsx:31`).
- Décision : ne pas les committer ni les corriger au Prompt 0 (aucun code fonctionnel). À traiter dans le commit de nettoyage du Prompt 1 : corriger l'`aria-label`, harmoniser la devise (aussi `ProductCard.jsx:15` et `Cart.jsx:56` affichent encore `$`), puis committer séparément.
