# Arbre : illustrations des fiches (feuilles validées 12/14, faites 14/14)

Statuts : [ ] à faire, [~] en cours, [x] faite, [v] validée par Louis, [!] bloquée
Prochaine feuille prête : aucune ; lot publié sur `main` le 27/12/2026, restent les images de minitalk et pipex après leurs corrections
Moniteur : claude-sonnet-5-6, effort high (26/12/2026)
Publication : une seule, quand le lot est complet (Louis, 26/12/2026 : « on ne publie pas a moitie »).
Connexion instable (26/12/2026) : un commit poussé après chaque feuille ; les commandes longues locales tournent en tâche de fond ; un agent coupé ne se relance que sur ordre de Louis.

- A [images déjà faites] : publication ; point de contrôle : rendu validé, suite complète verte
  - [v] A1 moniteur : trois images publiées
- B [born2beroot]
  - [v] B1 moniteur : exigences du sujet toutes tenues (26/12/2026)
  - [v] B2 builder : quatre images publiées (fait par sonnet/medium, une relance)
- C [programmes à lancer]
  - [x] M1 builder : images minitalk et pipex, à publier avec le lot (Louis, 26/12/2026)
  - [v] C1 builder : six images Codewars, validées (26/12/2026)
  - [v] P1 builder : quatre images des modules C++, validées (26/12/2026)
  - [v] W1 moniteur : sept images de webserv et d'inception, validées (26/12/2026) (fait par : sonnet/high)
  - [v] H1 moniteur : une image de conversation, validée (27/12/2026) (fait par : sonnet/high)
  - [v] N1 moniteur : deux images de netpractice, validées (26/12/2026)
  - [v] G1 moniteur : deux images de get_next_line sur le code corrigé, validées (27/12/2026) (fait par : sonnet/high)
- D [machines virtuelles, sur une couche ou une copie]
  - [v] L1 moniteur : quatre images de Little Penguin 1, validées (27/12/2026) (fait par : sonnet/high)
  - [v] L2 moniteur : six images de ft_linux, validées (27/12/2026) (fait par : sonnet/high)
- [v] S1 moniteur : seize images de la piscine, une par thème, push_swap en vue IDE et couleurs de l'éditeur corrigées, validées (27/12/2026) (fait par : sonnet/high)
- [x] F1 moniteur : restent sans image les huit fiches de Tressol-Chabrier, et elles seules (27/12/2026) ; minitalk et pipex sont à refaire après correction

## Faits pour la suite
- Machine virtuelle : couche jetable (`qemu-img create -b`), QEMU sans écran plafonné par `systemd-run`, clé SSH de la machine Linux acceptée en `root`, clavier branché à chaud par QMP (`device_add usb-kbd`) ; identifiant remplacé par `student` avant de recompiler, sur la couche seulement.
- Règle d'illustration : « Illustration d'un projet de code » de `docs/design/plan.md` ; gabarit `docs/design/tree/ide.py` ; format et outils de capture : `contexte.md` du projet.
- Code d'un dépôt privé montré dans une image : accord de Louis d'abord ; projet d'école : fragment seulement.
- B1 : sorties réelles dans `~/vm/born2beroot/sorties/` (utilisateur neutre `student`) ; `monitoring.sh` est celui reconstruit d'après le guide, pas l'original.
- B2 : `docs/design/tree/born2beroot.py` rend une image sans dépôt. Un agent builder n'a pas l'outil Skill : la garde d'interface lui refuse tout fichier `.css`.
- Codewars n'est pas un projet d'école : son code se montre déplié (Louis, 26/12/2026).
- `main` ne reçoit que des images que Louis a vues.
- W1 : relire chaque image à la recherche d'un défaut du code avant de la garder ; inception se rejoue sur une copie (`docker compose -p`, images déjà construites, mots de passe jetables), arrêtée par `down -v`.
- N1 : `docs/design/tree/netpractice.py` rend les deux images depuis le réseau de `netpractice_check.py` ; les légendes disent que ce programme est écrit pour la fiche.
- L2 (27/12/2026), choix de Louis : bureau Fluxbox, démarrage (menu GRUB et messages), preuves du sujet au terminal (partitions, noyau, paquet compilé depuis ses sources), et les deux schémas de sa publication (`docs/design/tree/ft_linux.py` ; la capture de la note est écartée). Disque restauré dans `~/vm/ft_linux/`, pilotage par `vm.py` au même endroit ; identifiant remplacé par `student` sur la couche, noyau recompilé ; clé SSH à ajouter en démarrant avec `init=/bin/bash`.
- Images ajoutées en l'absence de Louis (sa consigne du 27/12/2026) : elles restent sur `redesign/space` jusqu'à sa validation.
- L2 : la copie (`~/vm/ft_linux/work.qcow2`) porte le noyau renommé et la clé d'essai ; `./ssh.sh` s'y connecte, captures brutes dans `captures/`.
- S1 : `docs/design/tree/piscine.py` rend les six images depuis `code/piscine_*.txt` ; les programmes de démonstration ne sont pas publiés. Les défauts relevés vont à la séance de correction, aucune image ne les montre.
- 27/12/2026 : trois captures de Devpedia refaites sur le nouveau site publié (accueil, chapitre des pointeurs, graphe ; 1280 x 800 au facteur 1,5), à valider par Louis.
