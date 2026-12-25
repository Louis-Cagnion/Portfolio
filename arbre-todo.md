# Arbre : finir et vider la todo (feuilles validées 0/16, faites 0/16)

Statuts : [ ] à faire, [~] en cours, [x] faite, [v] validée, [!] bloquée
Prochaine feuille prête : R1, après les feuilles d'`arbre-attractivite.md`
Moniteur : claude-sonnet-5-6 / high
Ordre de Louis du 25/12/2026 : toute la todo, puis la vider. L'attractivité suit
`arbre-attractivite.md` ; cet arbre couvre le reste. Chaque branche se découpe en feuilles
minimales à son tour (squelette puis raffinement), d'après le texte de ses lignes de `todo.md`.

- Choix de Louis à recueillir sur pages rendues, en un seul passage
  - [ ] C1 builder : maquettes du Retour fiche ouverte, liens externes, noms d'étoiles au survol
    (881 à 940 px) et au toucher, clics ignorés pendant une animation, gravure « COPIE IMPOSSIBLE »
  - [ ] C2 builder : catégories proposées et maquettes du filtre des projets
  - [ ] C3 builder : maquette du retour du panneau abaissé pendant un saut d'étoile
- Corrections par rubrique (tests rouges puis correctif, un fichier à la fois)
  - [ ] R1 Projets et fiche : clic pendant le zoom, rotation, focus au passage de 880 px, saut
    d'un projet lié, écouteurs, découpage de `mount` et `createZoom`, styles de la fiche
  - [ ] R2 « Projets phares » : les neuf mineurs de la revue
  - [ ] R3 Compétences : reports de S8 (focus, anneau, duplications, en-têtes, hauteur)
  - [ ] R4 Parcours : reports de S7 (titre vertical, flèches, contrôles restants)
  - [ ] R5 Contact : reports de S9
  - [ ] R6 transverse : barre d'onglets à 200 %, garde-fou de chargement, CSP, mouvement réduit,
    `motion.js`, coût de `fit-words.js`
- Fonctions
  - [ ] F1 animation de changement de langue (effet « tableau à palettes »)
  - [ ] F2 panneau abaissé pendant un saut d'étoile ; dépend de C3
  - [ ] F3 filtre par catégorie ; dépend de C2
- Tests
  - [ ] T1 sondes et utilitaires partagés, cas instables, durée de la suite, rouges du plafonnement
- Pré-mortem puis clôture
  - [ ] P1 crashtester et analyst : un axe par feuille (tailles, zoom, moteurs, sécurité, contenu,
    interactions, accessibilité, réseau et performance, console)
  - [ ] P2 fixer : constats triés ; dépend de P1
  - [ ] P3 checker : suite complète et rendu ; `todo.md` vidé

## Faits pour la suite
- Décisions du 25/12/2026 : filtre par catégorie voulu, avec maquettes ; `data/*.json` non
  découpés ; pas d'originaux LinkedIn, illustrations manquantes à passer en revue à la fin.
- Captures de Devpedia : à refaire au seul signal de Louis.
