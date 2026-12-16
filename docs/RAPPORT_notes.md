# RAPPORT_notes.md — Notes pour le rapport (Partie 3)

> Squelette créé au Prompt 0. À remplir au Prompt 2 (ex. 22/23) et au fil des exercices.
> Rappel Prompt 7 : `docs/RAPPORT.md` = **max 3 pages**, commence par la conclusion ex. 20 (≤ 10 lignes).

## Conclusion ex. 20 — choix de la base (≤ 10 lignes, Prompt 1)

- [ ] À rédiger après l'ex. 20. Contenu attendu [PDF] : critères de choix MongoDB vs SQL pour ce catalogue.

## Explication 1 — Regex préfixe vs « contains » (Prompt 2, exigence écrite)

- [ ] À rédiger au Prompt 2 : pourquoi la recherche `q` utilise un préfixe ancré (`^...`, échapé) plutôt qu'un « contient » (`.*...`) — indexabilité, coût, cas d'usage. [À confirmer contre `partie3.pdf`]

## Explication 2 — Curseur vs `skip` (Prompt 2, exigence écrite)

- [ ] À rédiger au Prompt 2 : pagination par curseur (`_id`, `limit+1`) vs offset (`skip`) — stabilité sous insertions, coût, cas limites. [À confirmer contre `partie3.pdf`]

## Autres notes à collecter

- [ ] Index avant/après + coût d'un index (ex. 24, tableaux depuis `docs/mesures/`).
- [ ] Comptes de requêtes N+1 avant/après (ex. 25).
- [ ] `$match` en premier + pipeline vs `reduce` (ex. 26).
- [ ] ACID en 5 lignes (ex. 27).
- [ ] Injections, bcrypt, secrets (ex. 28).
- [ ] Tableau Mongoose vs Prisma + conclusion (ex. 29, médiane sur 50 000 lignes).
