# Chantier : Piscine en 8 planètes puis système RNCP6

Plan validé par Louis le 15/12/2026 (texte complet : « Attractivité » de `todo.md`). La Piscine est réalisée et vérifiée ; le système RNCP6 est la suite.

## Reste à faire

- Louis relit les textes anglais et les décisions de la Piscine ci-dessous, puis accepte ou non son report sur `main` (site et README seulement, jamais `docs/`, `tests/`, `tools/`).
- Jouer, avant ce report, les groupes `competences` (`?widths=390`) et `fiche` du banc : la rubrique Compétences renvoie maintenant vers les groupes de la Piscine.
- RNCP6, étapes 1 à 8 : maquettes rendues dans Chrome (teinte, place du 5e système, ordre), critère dans `docs/design/plan.md`, tests en rouge, réalisation, vérification, puis « Quatre systèmes » devient « Cinq » (FR, EN, README, `docs/design/plan.md`, `docs/design-checklist.md`, fixture).

## Restrictions et secours (Piscine)

| Famille | État attendu | Constat |
|---|---|---|
| Ne doit pas apparaître | Aucune phrase ni aucun résumé d'origine perdu | `node --test tests/unit/projects-piscine-groups.test.mjs` : 0 échec |
| Ne doit pas apparaître | Aucun cas propre à la Piscine dans le code | `grep -riE 'PISCINE_ID\|phonePis\|PIS_\|nearest' js css` : 0 résultat |
| Ne doit pas apparaître | Aucun défilement horizontal, aucune étiquette qui en chevauche une autre dans un système zoomé | groupe `projets` aux cinq largeurs : 0 rouge |
| Ne doit pas apparaître | Console vide, aucun tiret cadratin | console du parcours Projets ; `grep -rnP '\x{2014}' data js css` : 0 résultat |
| Cas particuliers | Groupe d'un seul module (Rush01, BSQ) : projet d'origine, identifiant gardé | test de données « groupe d'un seul module » |
| Cas particuliers | FR et EN : mêmes identifiants, même ordre, même nombre de planètes | `node --test` : cas « indépendance de la langue » |
| Cas particuliers | Titre long (« Récursivité et structures de données ») lisible à 320 px | rendu Chrome à 320 px, étiquette entière dans le cadre |
| Secours | Aucune dépendance externe nouvelle ; données absentes : repli existant de la rubrique inchangé | groupe `indisponible` du banc : 0 rouge |

## Décisions de Claude à relire par Louis

- Identifiants des 8 fiches : `terminal-scripts`, `c-foundations`, `memory-pointers`, `program-structure`, `recursion-data`, `team-rushes`, `rush01`, `bsq` (ceux de Rush01 et BSQ sont gardés).
- Rush01 et BSQ, seuls dans leur groupe : fiche d'origine inchangée (pas de « Modules de ce groupe : » devant un seul module).
- Textes anglais à relire : noms des groupes (« Terminal and scripts », « C fundamentals », « Memory and pointers », « Structuring a program », « Recursion and data structures », « Team rushes »), phrase d'ouverture « Modules in this group: », introduction (« each planet in this system groups several modules »).
- Planètes de la Piscine : taille unique (2 blocs), comme les autres systèmes.
- Rubrique Compétences : « Shell00 » et « Shell01 » liés à une même compétence deviennent une seule puce « Terminal et scripts » ; « C09 » devient « Structurer un programme ».
