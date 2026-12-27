# Arbre : Attractivité (chantier « Liens directs » : L1 à L3 faites, L4 en cours)

Statuts : [ ] à faire, [~] en cours, [x] faite, [v] validée, [!] bloquée
Prochaine feuille prête : L4, reste le rendu à montrer à Louis puis la publication ; Louis a choisi le 27/12/2026 « Retour ferme » et `?lang=` dans les liens
Moniteur : claude-sonnet-5-6 / high

Constats et décisions de chaque chantier : section « Attractivité » de `todo.md`. Les feuilles des chantiers suivants se découpent à leur tour venu.

- Projets phares sur l'accueil
  - [x] P1 builder : 3 maquettes du bloc (`docs/design/featured/?variant=a|b|c`) ; fait par : sonnet/medium
  - Choix de Louis (25/12/2026) : forme C sur ordinateur, A sur téléphone, clic sur l'image pour l'agrandir, suite d'images validée ; molette qui zoome et trois projets des maquettes validés ; critères A1 à A4 de `docs/design/plan.md`
  - [x] P1b builder : capture agrandie au clic (`lightbox.js`) ; fait par : sonnet/medium
  - [x] P1c builder : agrandissement en télé au style du hublot, fond assombri et page visible derrière (retour de Louis) ; fait par : sonnet/medium (relance)
  - [x] P1d builder : zoom à la molette et suite d'images (demande de Louis, télé validée) ; fait par : sonnet/medium
  - [x] P2 tester : tests rouges de A1, A2 et A4 ; dépend de : - ; niveau pressenti : sonnet/medium ; fait par : sonnet/medium (relance)
  - Rendu du bloc validé par Louis (25/12/2026), « Illustrations à venir » à la place de « Capture à venir »
  - [x] P3 builder : champ `featured`, bloc, `js/ui/lightbox.js` (images et vidéos) ; dépend de P2 ; fait par : sonnet/medium, anciens tests du repère repris par sonnet/low
  - [x] P4 analyst : revue ; dépend de P3
  - [x] P5 checker : suite complète et rendu ; dépend de P4
- Illustrations des fiches projet (critères A3 et A4)
  - [x] M1 moniteur : inventaire des projets publics à montrer et de la façon de les capturer (lot répétitif)
  - [x] M2 builder : 3 maquettes de la section (`docs/design/gallery/?variant=a|b|c`) ; dépend de : - ; niveau pressenti : sonnet/medium ; fait par : sonnet/medium
  - Choix de Louis (25/12/2026) : forme B, placée entre les étiquettes et la description
  - [x] M3 captures et vidéos des projets web (dont les vidéos de Louis, `~/Bureau/code/Web/portfolio-medias/`) ; dépend de M1
  - [x] M4 captures des projets en terminal ; dépend de M1
  - [x] M5 captures des projets graphiques en C (Xephyr) ; dépend de M1
  - [x] M6 tester : tests rouges de A3 ; dépend du choix de Louis et de P3
  - [x] M7 builder : section « Illustrations » des fiches ; dépend de M6
  - [x] M8 analyst : revue des illustrations ; dépend de M3, M4, M5, M7
  - [x] M9 checker : suite complète, rendu et restrictions de `plan.md` ; dépend de M8 ; lot publié et validé par Louis le 27/12/2026
- [x] Accès rapide (contact en clair, liens des dépôts et des publications LinkedIn)
- [x] Partage : image composée tenue à jour par un hook (`tools/share-image/`), titre « développeur tech », publié sur `main` le 27/12/2026 et carte vérifiée avec « Post Inspector »
- Liens directs vers une fiche et une constellation (`#projects/<id>`, `#skills/<id>`)
  - [x] L1 tests rouges (Node et groupe navigateur `liens`) ; fait par : sonnet/high
  - [x] L2 adresse et historique, fiches de projet ; fait par : sonnet/high
  - [x] L3 constellations ; fait par : sonnet/high
  - [~] L4 : relecture et suite complète faites (3144 réussis, 6 échecs niches connus) ; restent le rendu à montrer à Louis et la publication sur `main`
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
- M1, projets à montrer (25/12/2026, projets du Groupe exclus) : web : portfolio, chatbot (page en ligne ; une conversation demande Ollama), wiki, devpedia, comparateur de courses, Transcendence, Webserv, Inception (les trois derniers avec serveur ou Docker) ; terminal : libft, ultimate libft, ft_printf, get_next_line, push_swap, pipex, minitalk, minishell, philosophers, modules C++, rushs, Codewars ; graphiques C : fract-ol, Cub3D (vérifier l'origine des textures) ; dossier introuvable sur la machine Linux : Scop, Creativity box, outils pour les jeux ; rien à filmer hors d'une machine virtuelle : Born2beroot, ft_linux, Little Penguin 1 ; Netpractice : interface de 42, pas la sienne.
- M3 : captures dans `assets/projects/<id>/` (1920 x 1200) pour le portfolio et le comparateur (lieux fictifs : les lieux réels ne se publient jamais) ; chatbot : page vide sans son serveur, une vidéo de Louis est le seul moyen ; restent Transcendence, Webserv, Inception (serveur ou Docker).
- M2 : `js/ui/sheet.js` réécrit `#sBody` par `replaceChildren` : la section est un élément frère ou rendue par la fiche, et suit le projet affiché ; la vidéo agrandie est un frère de l'écran de zoom, qui capture pointeur et molette ; le Tab du dialogue saute les boutons internes de la vidéo (à régler en M7) ; `python3 -m http.server` ne permet pas d'avancer dans une vidéo, GitHub Pages si (code 206 vérifié).
- M5 : des textures de Cub3D reprennent des personnages sous droits (Mario, Sans, Isaac, Wall-E) : capturer avec murs, sol et ciel seuls ; la MiniLibX n'est pas sur la machine Linux.
- Contrat fixé avant P2 : données `projects.featured` (ids, vedette d'abord), `media` d'un projet (`{type: 'image'|'video', src, alt, poster?}`, sous `assets/projects/<id>/`), `home.featured` (`title`, `open`, `soon`, `zoom`), `ui.viewer` (`close`, `zoomIn`, `zoomOut`, `previous`, `next`, `position`, `imageMissing`, `videoMissing`) ; page : `section#featured` avant `#dossier`, `article.project[data-id]`, `button.open` qui passe par `openProject` ; module `js/ui/lightbox.js`, `openLightbox(win, media, start, caption, texts)` ; textes anglais à faire relire par Louis.
- M5 : `assets/projects/fract-ol/` et `assets/projects/cub3d/` (1920 x 1200). Recette : copie exportée dans le scratchpad, MiniLibX de 42Paris, `-Werror` retiré (ses types sont plus stricts) et deux prototypes en double supprimés de `mlx_int.h` ; Cub3D : version bonus, libft du dépôt `Ultimate_libft_C`, deux cartes écrites pour la capture ; `xvfb-run` puis `ffmpeg -f x11grab -draw_mouse 0`.
- P2 : groupe navigateur `vitrine` (69 cas) et `tests/unit/featured-data.test.mjs` (10) ; `featured-lightbox.js` à 726 lignes (plafond 750) ; la vidéo est dans `.lightbox-stage` ; `home.featured` et `ui.viewer` doivent entrer dans `tests/fixtures/valid-locale.json` ; le repère « Dossier du pilote » doit viser le bloc, comme la maquette.
- Captures de Devpedia (25/12/2026, décision de Louis) : gardées telles quelles ; son interface est en refonte, les refaire (accueil, chapitre, graphe) seulement à son signal.
- M4, choix de Louis (25/12/2026) : rendu C (couleurs du site) pour les captures en terminal ; l'image tient entière dans le hublot, coins épousant son arrondi, jamais de défilement : le détail se lit en l'agrandissant.
- M5, choix de Louis (25/12/2026) : ses trois captures du README de Cub3D (`assets/projects/cub3d/view-*.webp`), personnages sous droits compris (usage non monétisé, son choix) ; elles remplacent les deux captures précédentes. Schéma de base de Transcendence (`dbdiagram.png` du dépôt) à joindre à sa fiche en M7.
- P5 (25/12/2026) : suite complète 3021 réussis, 6 échecs niches déjà connus (200 à 240 px, texte à 200 ou 300 %) ; bloc publié sur `main` (`673a56f`).
- M6 : groupe `illustrations` (28 cas navigateur, 4 sous Node), rouges ; vérifiés par le moniteur après la coupure du testeur (sonnet/low).
- Accès rapide, Contact : maquettes `docs/design/contact/?variant=a|b|c` (agent coupé avant ses vérifications : largeurs de téléphone non vérifiées) ; choix de Louis attendu.
- Accès rapide, Contact : Louis choisit la variante A (25/12/2026), à construire avec ses tests.
- M7 (25/12/2026) : section construite (`js/ui/illustrations.js`, `js/ui/media-preview.js`, `css/illustrations.css`, règle `img.whole`), 13 fiches à médias ; contrôle à 200 % borné à la fiche (M7b).
- M8 : 1 important (coins droits de l'agrandissement d'une image étroite) et mineurs corrigés en M8b. Restent, avec les captures (M3, M4) : `creativity_box/planets.webp` et `minishell/commands.webp` rognées à la source, `portfolio/home.webp` d'avant « Projets phares », schéma de Transcendence flou au zoom (583 x 611, à reconstruire en plus grand).
- M8, à traiter avec la revue des « Projets phares » (`arbre-todo.md`, R2) : l'`aria-label` des hublots masque l'`alt` et « Image indisponible ».
- Illustrations validées par Louis et publiées sur `main` le 25/12/2026 (`ee36990`).
- [x] Flèches entre les fiches, en boucle : validées et publiées le 26/12/2026 (`5a15a13` sur `main`).
  - Demande : « soit en entier si on clique sur la liste, soit dans le systeme si on en ouvre un depuis une planete ».
  - Contrat : `#sheet` > `div.sheet-nav` à gauche de `#close` (`div.arrows`, boutons « ← » et « → », puis `p.sheet-count`) ; noms `projects.previous` / `projects.next` (« Projet précédent » / « Projet suivant », « Previous project » / « Next project ») ; compteur `ui.viewer.position` ; suite « liste » (bouton de la liste : tous les projets) ou « système » (planète, « Voir la fiche », puce liée) ; flèche inactive aux extrémités, sans boucle ; touches ← et → ; fermeture : focus sur l'entrée de liste ou la planète du projet montré ; pas de flèches pour un seul projet ; `#close` flotte à droite : le bloc ne doit pas le repousser dessous.
- [x] Images façon VS Code : sept images avec invite zsh et fiche « Libft JavaScript », publiées le 26/12/2026 (`43eb8d0`) ; captures mémoire et supplémentaires à suivre (`todo.md`).
- [x] Ligne de contact : validée et publiée le 26/12/2026 (`5a15a13`). À 844 x 390 la ligne tombe sous la barre d'onglets et le disque de 200 px a une gravure très petite.
- Suite complète du 26/12 : 3118 réussis, 6 échecs niches connus.

## Liens directs : restrictions et secours

À ne pas voir :

- Adresse qui ne dit pas ce qui est ouvert ; constat : ouvrir, passer à la fiche voisine, fermer par « × » puis Échap, changer de langue : l'adresse suit à chaque fois.
- Fiche ou constellation restée ouverte derrière une autre rubrique ; constat : Retour fiche ouverte.
- Fermeture qui fait quitter le site après une arrivée par un lien direct ; constat : ouvrir `#projects/<id>` dans un onglet neuf, fermer : la rubrique Projets reste.
- Erreur en console sur un lien valide ; constat : console ouverte sur les deux formes de lien.

Cas particuliers :

- Identifiant inconnu ou séquence `%` invalide : rubrique au repos, adresse ramenée à la rubrique, `console.error` qui nomme la valeur ; constat : `#projects/inconnu`, `#skills/%zz`.
- Arrivée directe sur téléphone (390 px), ordinateur et en mouvement réduit : la fiche ou la constellation demandée s'ouvre.
- Rechargement, puis Retour et Suivant : même écran retrouvé.
- Retour pendant une animation : l'écran final correspond à l'adresse.

Secours :

- Données non chargées : le lien reste dans l'adresse et « Réessayer » ouvre la fiche demandée ; constat : bloquer `data/fr.json`, puis débloquer.
