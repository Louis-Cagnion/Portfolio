# Arbre : illustrations des fiches (feuilles validées 3/12, faites 4)

Statuts : [ ] à faire, [~] en cours, [x] faite, [v] validée par Louis, [!] bloquée
Prochaine feuille prête : W1
Moniteur : claude-sonnet-5-6, effort high (26/12/2026)
Publication : une seule, quand le lot est complet (Louis, 26/12/2026 : « on ne publie pas a moitie »).
Connexion instable (26/12/2026) : un commit poussé après chaque feuille ; les commandes longues locales tournent en tâche de fond ; un agent coupé ne se relance que sur ordre de Louis.

- A [images déjà faites] : publication ; point de contrôle : rendu validé, suite complète verte
  - [v] A1 moniteur : trois images publiées
- B [born2beroot]
  - [v] B1 moniteur : exigences du sujet toutes tenues (26/12/2026)
  - [v] B2 builder : quatre images publiées (fait par sonnet/medium, une relance)
- C [programmes à lancer]
  - [!] M1 builder : deux images faites ; dépend de : rendu de minitalk vérifié à l'école, correction de pipex
  - [~] C1 builder : six images Codewars, à redonner avec le cœur du code déplié (Louis, 26/12/2026), après P1
  - [x] P1 builder : quatre images des modules C++, à valider (fait par sonnet/low)
  - [ ] W1 builder : webserv et site HTTPS d'inception, côté client dans le navigateur ; niveau pressenti : sonnet/high
  - [ ] H1 builder : chatbot, capture d'une conversation (réseau requis) ; niveau pressenti : sonnet/medium
  - [ ] N1 builder : netpractice, proposition validée par Louis ; niveau pressenti : sonnet/medium
- D [machines virtuelles, sur une couche ou une copie]
  - [ ] L1 builder : Little Penguin 1 ; l'original et son `.sha1` intacts ; niveau pressenti : sonnet/high
  - [ ] L2 builder : ft_linux depuis l'archive compressée, sur une copie ; schémas de la publication à recréer ; niveau pressenti : sonnet/high
- [ ] F1 moniteur : liste des fiches restées sans illustration, pour Louis ; dépend de : toutes les feuilles ci-dessus

## Faits pour la suite
- Règle d'illustration : « Illustration d'un projet de code » de `docs/design/plan.md` ; gabarit `docs/design/tree/ide.py` ; format et outils de capture : `contexte.md` du projet.
- Code d'un dépôt privé montré dans une image : accord de Louis d'abord ; projet d'école : fragment seulement.
- B1 : sorties réelles dans `~/vm/born2beroot/sorties/` (utilisateur neutre `student`) ; `monitoring.sh` est celui reconstruit d'après le guide, pas l'original.
- B2 : `docs/design/tree/born2beroot.py` rend une image sans dépôt ; `render.py` lancé tel quel recrée l'image mémoire de get_next_line, à ne pas commiter. Un agent builder n'a pas l'outil Skill : la garde d'interface lui refuse tout fichier `.css`.
- Codewars n'est pas un projet d'école : son code se montre déplié (Louis, 26/12/2026).
- `main` ne reçoit que des images que Louis a vues.
