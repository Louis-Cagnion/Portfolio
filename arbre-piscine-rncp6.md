# Chantier : Piscine en 6 planètes puis système RNCP6

Plan validé par Louis le 15/12/2026 (texte complet : « Attractivité » de `todo.md`). La Piscine est réalisée et vérifiée ; le système RNCP6 est la suite.

## Reste à faire

- Louis relit les textes anglais et les décisions de la Piscine ci-dessous, puis accepte ou non son report sur `main` (site et README seulement, jamais `docs/`, `tests/`, `tools/`).
- Jouer, avant ce report, les groupes `competences` (`?widths=390`) et `fiche` du banc : la rubrique Compétences renvoie maintenant vers les groupes de la Piscine.
- RNCP6 : voir « Arbre RNCP6 » plus bas (maquettes faites et choisies le 16/12/2026).

## Restrictions et secours (Piscine)

| Famille | État attendu | Constat |
|---|---|---|
| Ne doit pas apparaître | Aucune phrase ni aucun résumé d'origine perdu | `node --test tests/unit/projects-piscine-groups.test.mjs` : 0 échec |
| Ne doit pas apparaître | Aucun cas propre à la Piscine dans le code | `grep -riE 'PISCINE_ID\|phonePis\|PIS_\|nearest' js css` : 0 résultat |
| Ne doit pas apparaître | Aucun défilement horizontal, aucune étiquette qui en chevauche une autre dans un système zoomé | groupe `projets` aux cinq largeurs : 0 rouge |
| Ne doit pas apparaître | Console vide, aucun tiret cadratin | console du parcours Projets ; `grep -rnP '\x{2014}' data js css` : 0 résultat |
| Cas particuliers | Rush00, Rush01, Rush02 et BSQ forment un seul groupe « Rushs de la Piscine » (précision de Louis du 16/12/2026) | test de données « fiche du groupe rushes » |
| Cas particuliers | FR et EN : mêmes identifiants, même ordre, même nombre de planètes | `node --test` : cas « indépendance de la langue » |
| Cas particuliers | Titre long (« Récursivité et structures de données ») lisible à 320 px | rendu Chrome à 320 px, étiquette entière dans le cadre |
| Secours | Aucune dépendance externe nouvelle ; données absentes : repli existant de la rubrique inchangé | groupe `indisponible` du banc : 0 rouge |

## Décisions de Claude à relire par Louis

- Identifiants des 6 fiches : `terminal-scripts`, `c-foundations`, `memory-pointers`, `program-structure`, `recursion-data`, `rushes` (groupe des quatre rushs, titre « Rushs de la Piscine » ; l'ancienne décision qui gardait `rush01` et `bsq` à part est remplacée).
- Textes anglais à relire : noms des groupes (« Terminal and scripts », « C fundamentals », « Memory and pointers », « Structuring a program », « Recursion and data structures », « Team rushes »), phrase d'ouverture « Modules in this group: », introduction (« each planet in this system groups several modules »).
- Planètes de la Piscine : taille unique (2 blocs), comme les autres systèmes.
- Rubrique Compétences : « Shell00 » et « Shell01 » liés à une même compétence deviennent une seule puce « Terminal et scripts » ; « C09 » devient « Structurer un programme ».

## Arbre RNCP6 (16/12/2026)

Moniteur : sonnet/high (Sonnet 5.5, effort high du réglage de session).
Statuts : [ ] à faire, [~] en cours, [x] faite, [v] validée.

Choix de Louis sur maquettes rendues dans Chrome (16/12/2026) : teinte corail (soleil `#ffe9e2` puis `#ee6a52`, planète `#ffcabb` puis `#b8412c`) ; le 5e système, seul sur sa rangée, est centré au bureau ; ordre du plus récent au plus ancien, donc RNCP6 avant « 42 Perpignan » (après « Projets perso »). Ses mots : « les systèmes les plus récents passent en premier » (la note « après 42 Perpignan » était fausse).

Textes : tirés des README des trois projets, rien d'inventé ; brouillon FR et EN prêt, Louis les relit avant tout commit. Identifiants : `scop`, `ft_linux`, `little_penguin_1`. Titre officiel du RNCP6 non cité (le README du dossier source dit « Développement applicatif », la note de départ « Concepteur développeur de solutions informatiques » : Louis tranche).

- R [nœud] : système RNCP6 affiché, 5 systèmes ; point de contrôle : `node --test` vert, groupes `projets`, `fiche`, `indisponible` sans rouge, rendu Chrome au bureau et au téléphone
  - [ ] R.1 tester : tests rouges (5 systèmes dans l'ordre pro, perso, rncp6, school, piscine ; teinte distincte ; centrage du dernier système au bureau ; grille du banc) ; dépend de : - ; niveau pressenti : haiku/high
  - [ ] R.2 builder : données (script d'insertion), teinte, centrage, « Cinq systèmes » (FR, EN, README, fixture) ; dépend de : R.1 ; niveau pressenti : haiku/high
  - [ ] R.3 checker : tests complets du point de contrôle ; dépend de : R.2
  - [ ] R.4 moniteur : critère dans `docs/design/plan.md`, rendu Chrome, relecture des textes par Louis, commit, report sur `main` à sa validation (consigne du 16/12/2026)

## Restrictions et secours (RNCP6)

| Famille | État attendu | Constat |
|---|---|---|
| Ne doit pas apparaître | Aucun chiffre de la partie obligatoire (consigne de Louis du 16/12/2026) ; les bonus ne sont cités que s'ils ont été faits (ft_linux) ; aucun autre fait sans source | Chercher les notes et pourcentages (125, 154, 40/40, 100 %) dans le système `rncp6` : zéro ; chaque autre fait relu dans les README des trois projets sources |
| Ne doit pas apparaître | Aucun cas propre à RNCP6 dans le code, hors sa teinte | `grep -rniE "rncp6" js css` : une seule ligne (clé de `TINTS`) |
| Ne doit pas apparaître | Aucun défilement horizontal, aucune étiquette qui en chevauche une autre | groupe `projets` aux cinq largeurs : 0 rouge |
| Ne doit pas apparaître | Console vide, aucun tiret cadratin | console du parcours Projets ; `grep -rnP '\x{2014}' data js css` : 0 résultat |
| Cas particuliers | Nombre impair de systèmes au bureau : le dernier, seul sur sa rangée, est centré ; 4 et 6 systèmes inchangés ; téléphone en colonne inchangé | test de `geometry` : 5, 4, 6 systèmes, bureau et téléphone |
| Cas particuliers | FR et EN : mêmes identifiants, même ordre | `node --test` : cas « mêmes systèmes, dans le même ordre » |
| Cas particuliers | Titre long (« Little Penguin 1 ») lisible à 320 px | rendu Chrome à 320 px, étiquette entière dans le cadre |
| Secours | Aucune dépendance nouvelle ; données absentes : repli existant inchangé | groupe `indisponible` du banc : 0 rouge |
