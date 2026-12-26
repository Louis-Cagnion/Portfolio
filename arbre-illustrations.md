# Arbre : illustrations des fiches (feuilles validées 6/14, faites 8)

Statuts : [ ] à faire, [~] en cours, [x] faite, [v] validée par Louis, [!] bloquée
Prochaine feuille prête : H1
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
  - [x] W1 moniteur : sept images de webserv et d'inception validées sauf la capture de Monit, à montrer à Louis (fait par : sonnet/high)
  - [ ] H1 builder : chatbot, capture d'une conversation (réseau requis) ; niveau pressenti : sonnet/medium
  - [v] N1 moniteur : deux images de netpractice, validées (26/12/2026)
  - [ ] G1 moniteur : image mémoire de get_next_line, version obligatoire ; niveau pressenti : sonnet/medium
- D [machines virtuelles, sur une couche ou une copie]
  - [ ] L1 builder : Little Penguin 1 ; l'original et son `.sha1` intacts ; niveau pressenti : sonnet/high
  - [ ] L2 builder : ft_linux depuis l'archive compressée, sur une copie ; schémas de la publication à recréer ; niveau pressenti : sonnet/high
- [ ] S1 builder : six fiches de la piscine (scripts, fondations du C, mémoire, structure, récursivité, rushs), sorties au terminal, jamais la solution d'un exercice ; niveau pressenti : sonnet/medium
- [ ] F1 moniteur : liste des fiches restées sans illustration, pour Louis ; dépend de : toutes les feuilles ci-dessus

## Faits pour la suite
- Règle d'illustration : « Illustration d'un projet de code » de `docs/design/plan.md` ; gabarit `docs/design/tree/ide.py` ; format et outils de capture : `contexte.md` du projet.
- Code d'un dépôt privé montré dans une image : accord de Louis d'abord ; projet d'école : fragment seulement.
- B1 : sorties réelles dans `~/vm/born2beroot/sorties/` (utilisateur neutre `student`) ; `monitoring.sh` est celui reconstruit d'après le guide, pas l'original.
- B2 : `docs/design/tree/born2beroot.py` rend une image sans dépôt ; `render.py` lancé tel quel recrée l'image mémoire de get_next_line, à ne pas commiter. Un agent builder n'a pas l'outil Skill : la garde d'interface lui refuse tout fichier `.css`.
- Codewars n'est pas un projet d'école : son code se montre déplié (Louis, 26/12/2026).
- `main` ne reçoit que des images que Louis a vues.
- W1 : relire chaque image à la recherche d'un défaut du code avant de la garder ; inception se rejoue sur une copie (`docker compose -p`, images déjà construites, mots de passe jetables), arrêtée par `down -v`.
- N1 : `docs/design/tree/netpractice.py` rend les deux images depuis le réseau de `netpractice_check.py` ; les légendes disent que ce programme est écrit pour la fiche.
