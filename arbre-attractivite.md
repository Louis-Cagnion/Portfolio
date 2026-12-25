# Arbre : Attractivité (feuilles validées 0/5 pour les projets phares)

Statuts : [ ] à faire, [~] en cours, [x] faite, [v] validée, [!] bloquée
Prochaine feuille prête : P1
Moniteur : claude-sonnet-5-6 / high

Constats et décisions de chaque chantier : section « Attractivité » de `todo.md`. Les feuilles des chantiers suivants se découpent à leur tour venu.

- Projets phares sur l'accueil
  - [x] P1 builder : 3 maquettes du bloc (`docs/design/featured/?variant=a|b|c`) ; fait par : sonnet/medium
  - Choix de Louis (25/12/2026) : forme A sur téléphone, clic sur l'image pour l'agrandir ; forme sur PC et projets retenus à confirmer, puis critère dans `docs/design/plan.md`
  - [~] P1b builder : agrandissement de la capture au clic, dans les maquettes ; niveau : sonnet/medium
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
