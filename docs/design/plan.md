# Plan de la refonte spatiale : critères et décisions

Référence de la refonte spatiale (V1 livrée le 18/10/2026, plan validé par Louis le 08/10/2026) : critères d'acceptation par rubrique, journal des décisions de Louis et options écartées. Le code et les tests citent ses intitulés ; les critères à venir (filtre par catégorie, médias des fiches, animation de langue, panneau abaissé) s'y ajoutent.

Sections : [Principes](#principes), [Critères par rubrique](#critères-par-rubrique), [Décisions de Louis](#décisions-de-louis), [Options écartées](#options-écartées).

## Principes

- Chaque rubrique exporte `mount(root)`, qui construit sa structure une fois et rend `update(content)` (textes seuls), la forme qu'attend `MOUNTS` dans `js/main.js`. L'état (escale, constellation et étoile, système zoomé, fiche, disque) est gardé par identifiant lors d'un changement de langue.
- Le placement organique des constellations est calculé à partir de `id`, jamais du nom traduit. L'autre langue est préchargée après le premier rendu.
- Les couleurs, rayons et dessins restent dans le JS, indexés par `id` ou `body` ; les champs non textuels des données (identifiants, ordre, `href`, `level`, `body`, `at`, `now`, références de projets) sont égaux en FR et EN (`tests/data.test.mjs`).
- Contraintes : JavaScript vanilla en modules ES, 320 px minimum, `prefers-reduced-motion`, aucune barre de défilement horizontale, fichiers sous 750 lignes, aucun tiret cadratin.
- Tests Node : `node --test` depuis la racine ; `node --test tests/` prend le dossier pour un fichier et échoue.
- Vérifications manuelles dans Chrome : interactions réellement déclenchées ; mouvement réduit via le réglage Windows « Afficher les animations ».
- Méthode de revue : chaque proposition de design est montrée à Louis en pages réellement rendues et ouvertes dans Chrome (extension Claude in Chrome), un onglet par option ; il tranche sur le rendu, jamais sur un schéma texte.
- Pièges de la maquette (mesures, polices, boucle d'animation, recentrage) : `docs/design-checklist.md` §6, §8 et §9.

## Critères par rubrique

Chaque rubrique (S5 à S9) se termine par sa chasse aux cas limites et une vérification réelle dans Chrome, téléphones compris. Les tests citent ces critères mot pour mot.

| # | Rubrique | Fichiers | Critères de réussite |
|---|---|---|---|
| S5 | Accueil et dossier du pilote | `js/sections/home.js`, `css/home.css`, `index.html`, `js/main.js` | Conforme à la maquette, repère qui s'efface, aucun débordement à 320 px |
| S5b | Contenu indisponible des rubriques à venir | `data/fr.json`, `data/en.json`, `js/core/schema.js`, `css/layout.css` | Bloc `ui.unavailable` (`title`, `message`, `home`) validé et identique en structure FR/EN ; sous le titre et le chapeau de chaque rubrique encore montée par `mountSimple`, un panneau `.status.hud[data-state="error"]` (titre, message, barre en pointillés, bouton `.btn.primary[data-go="home"]`) à 32 px du chapeau, mis à jour à la bascule de langue ; aucun débordement aux cinq largeurs, bouton de 44 px ; chaque module S6 à S9 retire le panneau de sa rubrique |
| S6 | Projets et fiche | `js/sections/projects*.js`, `js/ui/sheet.js`, `css/projects.css` | Zoom, systèmes masqués, noms cliquables, liste, fiche accessible au clavier, intro de système placée selon la maquette validée, système de la Piscine (6 planètes regroupées par notion, disposition commune à tous les systèmes) lisible dès 320 px, cinq systèmes dont RNCP6 (au bureau deux par deux, le dernier seul sur sa rangée centré) |
| S7 | Parcours | `js/sections/journey*.js`, `css/journey.css` | Ouverture sur la position actuelle, flèches seules sur téléphone, toucher de l'escale actuelle qui descend à sa fiche |
| S8 | Compétences | `js/sections/skills*.js`, `css/skills.css` | Déploiement, plongée, retour sans à-coup, projets liés qui ouvrent la fiche, lien Devpedia placé selon la maquette validée |
| S9 | Contact | `js/sections/contact*.js`, `css/contact.css` | Copie avec repli, sillons, disque verrouillé puis moitié haute sur téléphone, annonces aux lecteurs d'écran |

S1 à S4 et S10 n'ont plus de critère propre : `docs/design-checklist.md` (§1 à §9), `tests/data.test.mjs`, `tests/texts.test.mjs`, `README.md` et les groupes `etats`, `langue`, `navigation` et `saut` de la suite navigateur (`tests/browser/`) les couvrent.

### Compétences : panneau pendant un saut (Louis, 18/10/2026, maquette validée le 27/12/2026)

- là où la barre d'onglets du bas est affichée, passer à une autre étoile abaisse le panneau de compétence au-dessus d'elle en 0,35 s, coupé sous la deuxième rangée de puces, et le remonte dès l'arrivée ; rien au bureau ni sous mouvement réduit.

### Projets phares et illustrations (25/12/2026)

- A1, bloc « Projets phares » : sous le premier écran, avant « Dossier du pilote » ; trois projets (Devpedia, Wiki Heartopia, Transcendence), avec leur résumé, leurs technologies et l'accès à leur fiche ; au-dessus de 55em un projet vedette à gauche (Devpedia) et deux petits panneaux empilés à droite ; à 55em et moins trois panneaux empilés ; un projet sans média montre « Illustrations à venir » ; le repère du premier écran nomme le bloc et y mène (il ne vise le dossier que sans projet phare), comme la maquette.
- A5, clarté de l'accueil (Louis, 27/12/2026, maquette C) : la télémétrie se titre « Mon parcours (télémétrie) » et le dossier « Qui je suis (dossier du pilote) », sans surtitre ; au-dessus de 55em, le bloc des projets tient sur un écran de 1536 x 662 (deux colonnes égales, vedette à gauche, petits panneaux en vignette à gauche du texte) ; à 55em et moins en portrait, les petits panneaux se réduisent à la vignette, au titre et au bouton, et la vedette perd son résumé (remplace A1 sur ce point).
- A2, agrandissement : un clic sur un média l'ouvre dans une télé au cadre du hublot, page assombrie visible derrière (jamais un plein écran opaque) ; les médias d'un projet se font défiler (boutons, flèches du clavier, balayage) ; sur une image, la molette zoome vers le pointeur et le glissement déplace l'image zoomée ; Échap, « Fermer » ou un clic hors du cadre ferment et rendent le focus.
- A3, fiches : un projet qui a des médias montre une section « Illustrations » entre ses étiquettes et le début de sa description, en forme B (un grand hublot avec sa légende, des vignettes qui choisissent son média), et chacun s'agrandit comme en A2 ; images et vidéos se mélangent dans la même suite ; sans média, aucune section. Chaque image tient entière dans son hublot et en épouse l'arrondi, sans barre de défilement : le détail se lit en l'agrandissant.
- A4, vidéos : jamais de lecture ni de son sans action du visiteur ; commandes natives du navigateur ; la lecture s'arrête au changement de média et à la fermeture ; pas de zoom sur une vidéo.

Restrictions et secours (interface web) :

| Famille | État attendu | Constat |
|---|---|---|
| Ne doit pas apparaître | Aucune barre de défilement horizontale | 320, 390, 768, 1280 et 2560 px puis texte à 200 % : `scrollWidth` au plus égal à `clientWidth` |
| Ne doit pas apparaître | Aucune erreur dans la console | Ouvrir chaque fiche à médias et l'agrandissement : zéro erreur, zéro réponse 4xx |
| Ne doit pas apparaître | Aucune donnée personnelle, aucun login ni nom de camarade, aucun projet du Groupe dans un média publié | Relire chaque image, et chaque vidéo image par image (une par seconde), avant son commit |
| Ne doit pas apparaître | Aucun média de plus de 5 Mo | Tester la taille de chaque fichier sous `assets/` |
| Cas particuliers | Projet sans média, avec un seul, avec huit | Fiche sans section ; agrandissement sans flèches ; huit vignettes sans débordement à 320 px |
| Cas particuliers | Clavier seul et mouvement réduit | Ouvrir, changer de média et fermer au clavier ; préférence activée : aucun mouvement |
| Secours | Média introuvable ou illisible | Renommer le fichier : « Image indisponible » ou « Vidéo indisponible », le reste de la fiche utilisable |

### Liens directs (27/12/2026)

- L1, adresse : une fiche projet a `#projects/<id>`, une constellation `#skills/<id>` ; l'adresse suit ce qui est ouvert, flèches entre fiches comprises.
- L2, arrivée : un lien ouvre la fiche (la caméra rejoint la planète, comme « Voir la fiche ») ou déploie la constellation, plan amené à l'écran.
- L3, Retour (choix de Louis, maquette jouable) : il ferme la fiche ou la constellation et reste sur la rubrique ; « × » et Échap ne laissent aucune entrée d'historique. Écartée : Retour qui quitte la rubrique.
- L4, langue (choix de Louis) : `?lang=en` ou `?lang=fr` avant le `#` passe devant la langue mémorisée.
- L5, lien inconnu : rubrique au repos, adresse ramenée à la rubrique, erreur en console.

### Aperçu du lien partagé (27/12/2026)

- P1, balises : l'en-tête d'`index.html` porte le titre et la description de `data/fr.json` (`meta`), leurs copies `og:title`, `og:description` et `og:image:alt`, `og:type`, `og:url` et `link rel="canonical"` à l'adresse publiée, `og:image` en adresse absolue avec sa largeur et sa hauteur, et `twitter:card` en `summary_large_image`.
- P2, image : `assets/share.png`, 1200 x 630, 5 Mo au plus : le nom et le métier (coupés au premier « , » de `meta.title`), « Formé à 42 Perpignan » et tous les systèmes de projets avec une planète par projet.
- P3, image à jour : un commit qui change le titre, les systèmes ou les projets regénère l'image (hook `tools/git-hooks/pre-commit`, activé une fois par clone : `git config core.hooksPath tools/git-hooks`) ; `tools/share-image/signature.txt` dit de quelles données elle vient, et le test échoue quand elle est périmée.

Restrictions et secours :

| Famille | État attendu | Constat |
|---|---|---|
| Ne doit pas apparaître | Aucune image périmée après l'ajout d'un projet | Ajouter un projet à `data/fr.json` sans regénérer : `node --test tests/share.test.mjs` échoue |
| Cas particuliers | Plus de systèmes qu'aujourd'hui : tous restent dans le cadre | Générer avec un système de plus : aucun astre rogné |
| Secours | Chrome absent au moment du commit : commit refusé avec la cause | Générer avec `CHROME` vers un chemin absent : message qui le nomme, code non nul, image inchangée |

## Décisions de Louis

- Aperçu du lien (Louis, 27/12/2026), maquettes rendues dans Chrome : image composée (nom, métier, systèmes de projets), qui s'actualise quand un projet ou un système s'ajoute ; titre « Louis Cagnion, développeur tech » (sans « apprenti », pour ne pas le changer avec l'ancienneté) ; l'accueil dit « Apprenti développeur tech » au lieu de « Alternant Ingénieur Tech & Data ».
- Projets phares et illustrations (25/12/2026) : projet vedette sur ordinateur et trois panneaux sur téléphone ; agrandissement avec zoom à la molette et suite de médias ; les trois projets ci-dessus ; une section d'illustrations dans les fiches, qui montre les projets autant que possible, avec images et vidéos mélangées.
- Contact en clair (25/12/2026), maquettes `docs/design/contact/` : variante A, une ligne discrète avec l'e-mail, LinkedIn, GitHub et Codewars ; le disque reste au premier rôle (cela remplace, pour cette ligne, l'option écartée le 08/10/2026). Là où le bouton du disque n'apparaît pas (bureau, grand téléphone couché), la ligne est sous le message, alignée à gauche avec lui ; là où il apparaît, elle est masquée : il dit déjà comment obtenir les contacts (26/12/2026).
- Flèches entre fiches de projets (25/12/2026) : « ← » et « → » et compteur en tête de fiche, à gauche de la croix ; ouverte depuis la liste, la fiche parcourt tous les projets, sinon ceux du système ; en boucle (26/12/2026), touches ← et →.
- Illustration d'un projet de code (bibliothèque, outil, programme), règle de Louis du 26/12/2026 (`docs/design/tree/ide.py`) :
  - une fenêtre VS Code : explorateur du dépôt, fichier ouvert, vrai code recopié avec ses numéros de ligne ;
  - l'image montre la composante principale annoncée par la fiche, jamais un détail annexe (gestion mémoire, options) ;
  - un terminal intégré montre la sortie réelle du projet, jamais inventée ;
  - une image par thème (Louis, 27/12/2026) : chaque image porte sur une seule chose (tri, conversion, mémoire...) ; plusieurs fonctions du thème, et l'éditeur montre le code qui produit chaque résultat du terminal ; couleurs de l'éditeur de Louis (« #include » violet, fichiers inclus orange) ;
  - remplissage (Louis, 27/12/2026) : un terminal plein cadre seulement si les commandes remplissent au moins les deux tiers de l'image, ou s'il n'y a pas de code à montrer (machine virtuelle) ; sinon la vue IDE, commandes dans son terminal intégré ; avec quelque chose de graphique à montrer, de petites fenêtres de terminal sur la vue graphique conviennent aussi (bureau de ft_linux). Contrôle : le rendu d'un terminal plein cadre échoue sous les deux tiers (`born2beroot.py`) ;
  - projet d'école : fragment seulement, le reste replié, jamais la solution d'un exercice ;
  - aucun login, e-mail, chemin ni nom de machine ; code d'un dépôt privé : accord de Louis d'abord.
  - but lié à une notion importante que l'exécution seule ne montre pas (gestion mémoire, par exemple) : des exemples la démontrent par un test fiable qui peut échouer (mémoire : valgrind, chemins normaux et échecs d'allocation) ; un défaut trouvé se dit à Louis et va à sa séance globale de correction ; en attendant, l'image ne montre ni le problème ni une robustesse que le code n'a pas, et aucun texte ne l'annonce (Louis, 26/12/2026) ; notion étrangère au but : rien à montrer ;
  - plusieurs captures quand le projet a plusieurs points principaux, une seule sinon : aucune image ajoutée pour faire nombre ;
  - aucune capture qui montre ce portfolio lui-même, même quand un projet le sert : le visiteur y voit une erreur (Louis, 26/12/2026).
- Langue par défaut : français, choix du visiteur mémorisé.
- Le lien Devpedia des compétences et les introductions des catégories de projets sont conservés.
- Liens d'une fiche (Louis, 27/12/2026) : une seule phrase, l'introduction puis les liens qui existent (site, « sur GitHub », « sur LinkedIn ») séparés par « • ».
- Tout lien vers un autre site s'ouvre dans un nouvel onglet (Louis, 27/12/2026) ; un `mailto:` reste sans cible.
- Les contenus (textes proposés le 08/10/2026 d'après ses dépôts, dates, ouverture de « Je me présente », photo) ont été reportés dans `data/*.json` après validation de Louis.
- `css/home.css` se charge par un `<link>` dans `index.html`, après `css/layout.css`, et non par une injection depuis `home.js` (10/10/2026).
- Les modules de rubrique suivent la forme de `MOUNTS` (`mount(root)` qui rend `update(content)`), et chacun remplace dans `js/main.js` le montage minimal de sa rubrique (10/10/2026).
- La Piscine devient un quatrième système à côté de Tressol-Chabrier, personnel et 42, avec une planète par groupe de modules (6 planètes, voir les décisions des 15 et 16/12/2026).
- « Contenu indisponible » sur les rubriques encore sans contenu, variante B rendue dans Chrome (titre et chapeau gardés, panneau d'erreur dessous, bouton « Retour à l'accueil ») ; FR « Ce secteur n'a pas encore été cartographié, le pilote n'a pas encore trouvé le mode hyperespace. Reviens plus tard. », EN « This sector hasn't been charted yet, the pilot hasn't found hyperspace mode yet. Come back later. » ; titre « Contenu indisponible » / « Content unavailable », bouton « Retour à l'accueil » / « Back to home » (10/10/2026).
- Points de rupture en em (43.75em, 51.25em, 55em, soit 700, 820 et 880 px à la taille de police par défaut), en CSS comme dans `BREAKPOINTS` : la barre d'onglets prend le relais quand le texte agrandi ne tient plus dans la barre du haut (10/10/2026).
- Textes du cœur de Contact sans clé jusqu'ici, repris de la maquette : annonce au focus « Copier l'email » / « Copy email », gravure après échec « COPIE IMPOSSIBLE » / « COPY FAILED », `aria-label` « Copier l'adresse e-mail » / « Copy the email address » (10/10/2026).
- Module JS qui ne charge pas (fichier introuvable, réseau coupé) : le panneau `#status` affiche « L'intrication quantique s'est rompue. » / « Quantum entanglement has been broken. » avec « Réessayer », qui recharge la page (10/10/2026).
- Barres à l'étroit, maquettes rendues dans Chrome : le nom de la barre du haut se coupe sur deux lignes quand la place manque, le point vert restant rond (8 px, sans rétrécir) ; sous 16.25em (260 px en police normale, 780 px à 300 %), FR/EN passe en vertical avec un rayon de 10 px (nouveau jeton), et la barre d'onglets passe en icônes seules (libellé gardé pour les lecteurs d'écran). Un seul onglet est mis en avant (libellé d'origine sous l'icône, case élargie à sa taille, icône à 1.25rem) : l'onglet survolé ou focalisé au clavier, sinon celui de la rubrique courante. La couleur de sélection reste sur la rubrique courante et ne change qu'au clic. Les autres icônes se partagent le reste, chacune à `min(1.25rem, largeur de sa case - 4px)` (20 px en police normale), sans jamais descendre sous une case de 24 px : un libellé qui n'y tient pas voit sa police réduite. Le passage d'un onglet mis en avant à un autre est progressif (largeurs des cases animées sur `--dur`, libellé en fondu), d'après la largeur des libellés mesurée en JS (10/10/2026).
- Parcours sur téléphone (700 px et moins), variante C rendue dans Chrome : seule l'escale choisie reçoit le focus au Tab (`tabindex="0"`), les autres `tabindex="-1"`, les flèches ↑ ↓ changeant d'escale ; au bureau, toutes les escales restent au Tab (10/10/2026).
- Parcours au bureau, deux variantes rendues dans Chrome (11/10/2026) : les libellés des escales de Codewars et de « RNCP 6 » sont alignés à droite, à gauche de leur astre, car le vaisseau à quai sur l'escale suivante traversait leur date dans la maquette (en français comme en anglais) ; la règle est `LABEL_CLIMB` dans `js/sections/journey.js` (montée du tracé au-delà de laquelle le libellé du dessus passe à gauche).
- Projets, trois décisions de Louis du 12/10/2026 (variante C rendue dans Chrome pour la première) : (1) les planètes de la Piscine ont des tailles variables comme celles des autres systèmes, selon la longueur du texte de leur projet (somme des caractères des blocs), classées par rang de la plus courte à la plus longue, de 8,4 à 13 unités avec une égalité départagée par l'ordre des projets (calculées sur la langue des données affichées : les rangs diffèrent légèrement entre français et anglais, les positions jamais) ; les autres systèmes gardent la règle des blocs (`planetSize`) ; (2) tout le système est sélectionnable en vue générale : un clic sur son soleil, sur une planète ou sur le reste de sa cellule le zoome ; (3) aucune planète ne s'ouvre ni ne se focalise tant qu'aucun système n'est zoomé (soleils et liste restent le chemin au clavier), elles ne le deviennent que dans le système zoomé ; l'introduction de la rubrique devient « Sélectionne un système pour t'en approcher, puis une planète pour ouvrir son projet. » / « Select a system to fly closer, then a planet to open its project. » (texte proposé, à relire par Louis).
- Plafonnement général des textes (11/10/2026) : tout texte dont le plus long mot ne tiendrait pas sur une ligne dans sa largeur voit sa taille de police plafonnée, dans tout le site, jamais un mot coupé ni un débordement ; un texte dont les mots tiennent ne change pas.
- Projets, maquettes S6 rendues dans Chrome (11/10/2026) : l'introduction d'un système se place sous le plan, sur toute la largeur de la page, et ne s'affiche que système zoomé ; la liste des projets est masquée pendant un zoom (les planètes ouvrent les fiches) ; au bureau, quatre systèmes deux par deux au repos et plan de la Piscine zoomée de la maquette B (orbites de 215 unités au plus) ; planètes de la Piscine de mêmes tailles que celles des autres systèmes ; teinte azur de la Piscine (soleil `#e2f0ff`/`#4f8cff`, planète `#bcd8ff`/`#2f62c9`) ; sur téléphone, toutes les étiquettes de la Piscine zoomée, les planètes de la Piscine gardent leur taille normale avec une zone de toucher de 44 px (« le diamètre moyen d'un pouce », lecture R1 choisie par Louis), le plan s'agrandissant en hauteur si besoin ; si deux zones de toucher se touchent, le toucher choisit la planète dont le centre est le plus proche du centre du pouce.
- Projets, rendu final validé par Louis (13/10/2026) ; sur téléphone, les zones de toucher de 44 px des planètes de la Piscine zoomée restent visibles (option « Avec zones visibles » des maquettes S6 : remplissage et filet de teinte `--live`, `css/projects.css`, règle `.sys.on .planet.nearest .pl-hit`).
- Projets, Piscine regroupée par notion (plan validé par Louis le 15/12/2026) : les 20 modules deviennent 6 planètes (Terminal et scripts, Fondations du C, Mémoire et pointeurs, Structurer un programme, Récursivité et structures de données, Rushs de la Piscine ; précision de Louis du 16/12/2026 : Rush00, Rush01, Rush02 et BSQ sont tous des rushs de la Piscine, donc un seul groupe), chaque fiche de plusieurs modules ouvrant par « Modules de ce groupe : » puis une liste « module : phrase », sans perdre un texte ; la Piscine suit la disposition commune (orbites, cases et tailles par nombre de blocs) : cela remplace, pour la Piscine, les décisions du 11, 12 et 13/10/2026 sur ses tailles par longueur de texte, ses cinq orbites et les zones de toucher de 44 px sur téléphone. Choix de Louis du 15/12/2026 pour les étiquettes qui se chevauchaient sur téléphone, dans tous les systèmes : dans le système zoomé, les étiquettes qui se chevauchent sont écartées (`spreadBoxes`, `spreadLabels`), à toute largeur, sans sortir du cadre de la caméra.
- Projets, système RNCP6 (choix de Louis du 16/12/2026, trois maquettes rendues dans Chrome) : cinquième système, rangé du plus récent au plus ancien (Tressol-Chabrier, Projets perso, RNCP6, 42 Perpignan, Piscine 42), teinte corail (soleil `#ffe9e2`/`#ee6a52`, planète `#ffcabb`/`#b8412c`) ; au bureau, quand le nombre de systèmes est impair, le dernier, seul sur sa rangée, est centré (cela remplace « quatre systèmes deux par deux » du 11/10/2026) ; ses trois projets (Scop, ft_linux, Little Penguin 1) reprennent les README de l'école, sans chiffre de la partie obligatoire (consigne du 16/12/2026 : seulement si les bonus ont été faits), relus par Louis avant leur publication.
- Compétences, maquettes S8 rendues dans Chrome (13/10/2026) : le lien Devpedia se place avant le plan, entre le chapeau et les constellations, sur toute la largeur de la page (choix de Louis du 18/10/2026, qui remplace D4 du 17/10/2026 ; D4 avait remplacé D2 du 13/10) ; le parcours d'un projet lié part de R2 (saut vers Projets, système zoomé, fiche) mais la caméra va jusqu'à l'astre, c'est-à-dire la planète du projet ; lecture R2b choisie le 17/10/2026 sur les maquettes de S8.A1b : un seul mouvement de caméra du plan d'ensemble à la planète, sans arrêt sur le système, puis la fiche ; à la fermeture le focus va à la planète et la caméra revient au système ; phrase du lien Devpedia tutoyée (« tu peux consulter », point final ajouté) ; légende des astres au format « Galaxie : Avancé » (niveau tel que `skills.levels`) ; disposition téléphone P2 choisie le 17/10/2026 : en plongée, le nom de l'étoile se place sous l'astre, dans le cadre visible du plan (hors de la barre du haut), le saut de hauteur du plan à l'entrée et à la sortie étant corrigé par une hauteur animée.
- Compétences, noms d'étoile sur deux lignes (choix de Louis du 18/10/2026) : le champ facultatif `nameLines` trace le nom sur deux lignes, décalé de 24 px vers la gauche en vue d'ensemble ; `name` reste la source du panneau, des puces et des `aria-label`.
- Compétences, noms d'étoile au survol sur ordinateur (choix de Louis du 15/11/2026) : tous les noms de la constellation survolée s'affichent, sans se chevaucher ni sortir du plan ; chaque nom reste au plus près de son astre (place habituelle au-dessus, sinon dessous, sur un côté, glissé à droite ou à gauche, en dernier un cran plus haut ou plus bas), le nom le plus long gardant sa place quand un plus court peut se décaler ; un nom ne dépasse pas de plus de 20 % de la cellule de sa constellation et évite les titres et les astres des constellations voisines ; sur téléphone, où les noms sont masqués au repos, la place habituelle ne change pas.
- Compétences, vue d'ensemble sur téléphone en paysage (mise en page téléphone, hauteur de 32em au plus) : 4 constellations par ligne ; à l'arrivée, sans défiler, le titre et la première rangée, titres de constellation compris, sont au-dessus de la barre d'onglets ; aucune rangée ne dépasse la place entre la barre du haut et la barre d'onglets ; le chapeau et le lien Devpedia passent sous les constellations, ordre du document compris, par exception à la place choisie le 18/10/2026 ; une rotation du téléphone met à jour grille et ordre sans rechargement ; portrait, bureau et vue déployée inchangés (choix de Louis du 25/12/2026, maquette A) ; à partir de 43.75em de large, les 4 colonnes occupent toute la largeur, sans changer la taille des constellations (demande de Louis du 25/12/2026).

## Options écartées

À ne pas reproposer sans demande explicite de Louis.

| Sujet | Option écartée | Raison |
|---|---|---|
| Direction | « Atlas céleste » (serif, bleu de Prusse) | Non retenue d'emblée |
| Direction | « Deep Field » et « Console de mission » seules, hybride à bandeau de télémétrie | Fusionnées : style et télémétrie de la console, palette, animations et navigation du Deep Field ; le bandeau horizontal n'a pas plu |
| Palette | Graphite et orange signal | Bleu nuit et or préféré |
| Nom | Nom de famille en lettres creuses (Unbounded) | Police non appréciée |
| Compétences | Radar à secteurs | Constellations jugées plus stylées |
| Compétences | Constellations en zigzag « dépliées » | La génération organique précédente était mieux |
| Compétences | Étoile, planète, lune, étoile morte | Remplacées par galaxie, nébuleuse, géante jaune, étoile en roche magmatique craquelée |
| Parcours | Courbe horizontale sur mobile | Trop fine et trop petite |
| Parcours | Anneau comme marqueur | Remplacé par le vaisseau |
| Parcours | Ouverture sur la première escale | Position actuelle préférée |
| Parcours | Glisser ou molette sur la trajectoire pour changer d'escale sur téléphone | Gêne le défilement de la page : flèches seules |
| Transition | Zoom en un seul temps avec glissement vertical | Remplacé par le saut en deux temps centré |
| Projets | Missions avec écussons brodés, grille de cartes | Systèmes orbitaux préférés |
| Projets | Zoom avec panneau latéral listant les projets du système | Noms affichés sur les planètes préférés |
| Je me présente | Paragraphes fondus dans les escales du parcours, sans section dédiée | Une section « Je me présente » visible est attendue |
| Je me présente | Section en haut ou en bas du parcours | Sous l'accueil préféré |
| Contact | Canal de transmission (oscilloscope), antenne et satellites, amarrage du vaisseau, carte d'embarquement | Disque d'or préféré |
| Contact | Adresse, boutons et liste des réseaux en texte à côté du disque (et ses variantes téléphone : sans sillons, disque collant, disque à côté) | Le disque seul porte les contacts, pour inviter à le manipuler |
| Contact | Adresse gravée remplacée par « ADRESSE COPIÉE » au clic, ligne d'état visible sous le texte | L'adresse gravée reste intacte et le disque suffit (la ligne d'état n'existe plus que pour les lecteurs d'écran) |
| Contact | Sur téléphone, sillons du disque entier touchés directement (premier toucher pour voir, second pour ouvrir) | Anneaux trop fins (environ 20 px) : le disque s'ouvre d'abord sur sa moitié haute agrandie |
| Favicon | Monogramme LC, orbite, viseur | Trajectoire préférée |
