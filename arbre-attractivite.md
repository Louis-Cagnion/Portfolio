# Arbre : Attractivité (feuilles validées 0/8 pour les projets phares, faites 4/8)

Statuts : [ ] à faire, [~] en cours, [x] faite, [v] validée, [!] bloquée
Prochaine feuille prête : aucune, choix de Louis attendu avant P2
Moniteur : claude-sonnet-5-6 / high

Constats et décisions de chaque chantier : section « Attractivité » de `todo.md`. Les feuilles des chantiers suivants se découpent à leur tour venu.

- Projets phares sur l'accueil
  - [x] P1 builder : 3 maquettes du bloc (`docs/design/featured/?variant=a|b|c`) ; fait par : sonnet/medium
  - Choix de Louis (25/12/2026) : forme C sur ordinateur, A sur téléphone, clic sur l'image pour l'agrandir, suite d'images validée ; rôle de la molette et projets retenus à confirmer, puis critère dans `docs/design/plan.md`
  - [x] P1b builder : capture agrandie au clic (`lightbox.js`) ; fait par : sonnet/medium
  - [x] P1c builder : agrandissement en télé au style du hublot, fond assombri et page visible derrière (retour de Louis) ; fait par : sonnet/medium (relance)
  - [x] P1d builder : zoom à la molette et suite d'images (demande de Louis, télé validée) ; fait par : sonnet/medium
  - [ ] P2 tester : tests rouges ; dépend du critère
  - [ ] P3 builder : réalisation (champ `featured`, bloc) ; dépend de P2
  - [ ] P4 analyst : revue ; dépend de P3
  - [ ] P5 checker : suite complète et rendu ; dépend de P4
- Médias des fiches projet
- Accès rapide (contact en clair, liens des dépôts)
- Partage (balises d'aperçu du lien)
- Liens directs vers une fiche et une constellation
- Clarté de l'accueil

## Faits pour la suite
- P1 : le repère de `js/sections/home.js` a son écouteur et son observateur vers le dossier, à retargeter à l'intégration.
- P1 : en paysage téléphone (`max-height: 500px`), capture à gauche, sinon aucun projet ne tient sous le titre.
- P1 : sur téléphone, les trois formes rendent presque pareil ; les boutons mènent à `#projects`, l'ouverture directe de la fiche reste à concevoir.
- P1 : textes hors `data/` à valider, avec leur anglais : « Projets phares », « Voir la fiche », « Capture à venir », « Capture d'écran : {titre} ».
- P1 : refaire la capture de Devpedia avant intégration (faute « Acceuil » dans sa barre).
- P1b : en portant `lightbox.js` dans le site, ajuster l'import de `dom.js` et le chemin de la feuille, et passer « Taille réelle », « Fermer », « Image indisponible » et « Agrandir la capture : {titre} » dans `data/*.json` ; garder le `tabindex="-1"` du dialogue et l'arrêt d'Échap (sinon `js/ui/sheet.js` ferme la fiche à la place).
- P1c : cadre commun aux vignettes et à l'agrandissement dans `porthole.css`, à porter avec `lightbox.js`.
- P1d : `openLightbox(win, images, start, caption)` et `lightbox-zoom.js` ; zoom maximal = max(x2, image à `PIXEL_RATIO` 0,5 px CSS par pixel), soit x2 sur ordinateur et environ x2,7 sur téléphone, à confirmer par Louis (1 rendrait la taille réelle sur téléphone).
- P1d : à porter avec le bloc : textes « Dézoomer », « Zoomer », « Image précédente », « Image suivante », « 1 sur 3 », « (3 images) » et les textes alternatifs, en français et en anglais, dans `data/*.json` (liste d'images par projet).
