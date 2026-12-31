# Studio d’avatar

**Statut :** terrain préparé le 31 déc. 2026. Les habitants varient en jeu, le studio marche, les visages sont des essais. Les têtes détaillées restent à faire.

Deux besoins :

- dans le jeu, ne plus croiser des clones du même personnage ;
- dans les cut scenes, montrer des émotions avec le visage et les yeux.

## Lancer

`pnpm avatar` ouvre `avatar.html` sur le serveur de dev. L’outil est local, comme le [studio de cut scenes](studio.md). Il n’est jamais publié avec le jeu.

| Raccourci | Effet |
| --------- | ----- |
| Ctrl+Z, Ctrl+Y | Annuler, rétablir |
| Ctrl+S | Enregistrer dans `avatars/cast.json` |

- **À gauche :** les personnages importants, leur corps, leur tenue, leur teint, leur taille et leur [morphologie](#morphologie-et-tenue). Awa et Tor ne se retirent pas.
- **Au centre :** la personne dans la vallée, vue de face, de profil ou en pied, avec l’heure. « Gros plan » et « Version du jeu » comparent les deux résolutions.
- **À droite :** dix expressions et leur force, le regard, huit formes du visage une par une, le clignement.

Un personnage ajouté est enregistré, mais ni le jeu ni les cut scenes ne l’emploient encore. Seuls Awa et Tor servent aux cut scenes.

## Les habitants du jeu

Un avatar tient en quatre réglages : peau, cheveux, roux, taille. Il se calcule depuis la graine de la colonie et le numéro de la personne. La sauvegarde ne change pas. Un enfant tient de ses deux parents, avec un petit écart.

- La teinte se fait dans le shader, sans texture ni modèle en plus. Les vêtements ne changent pas. Les cheveux gris des anciens restent gris.
- **La taille reste dans celle de l’âge.** L’avatar ajoute au plus 5 %. Le plus grand enfant reste plus petit que le plus petit adolescent, et de même pour l’adolescent et l’adulte. Un test le garantit.
- Tous partagent encore la même tête par corps. Coupes, barbes, formes de visage et cicatrices viendront en [pièces à combiner](gdd/bases-gros-plan.md#des-pièces-à-combiner).

## Morphologie et tenue

Repris de l’éditeur d’avatar w3dts de l’auteur : des formes nommées qui vont de −1 à 1, et des vêtements qui suivent le corps. Zéro rend toujours le corps d’origine.

- **Corps, à tous les âges :** corpulence, ventre, épaules, hanches.
- **Visage, adultes seulement :** mâchoire, joues, menton, nez. Les expressions jouent par-dessus.
- **Vêtements :** chaque point du vêtement prend ce que la peau voisine a bougé. La coupe ne change pas.
- **Tenue :** sans vêtement, hiver, été, voyage. Le studio ne propose que les tenues taillées pour le corps. Changer de corps retire une tenue qui ne va plus.
- **Limites :** ces formes sont calculées, pas sculptées. Une vraie forme ronde ou carrée attend les [bases détaillées](gdd/bases-gros-plan.md). La lumière sur la peau ne suit pas la déformation.
- **Studio seulement :** la fiche garde ces réglages, mais ni le jeu ni les cut scenes ne les lisent encore. Dans l’intro, Awa et Tor portent leur tenue usée, d’un seul bloc.

## Deux résolutions

**Figé, 31 déc. 2026.** Chaque personnage important a deux versions : très détaillée pour les cut scenes, simple pour le jeu. Les deux sortent de la même base, pour se ressembler.

- Le gros plan se range dans `public/models/gros-plan/`, sous le nom du corps du jeu. Il s’inscrit dans `DETAILED_BODIES`, dans `src/mocup/blockout/detailedBodies.ts`.
- Seuls les deux studios le chargent. Le jeu ne le télécharge jamais.
- Il garde les os du jeu, dans le même ordre, avec les yeux à la fin. Les gestes et les tenues marchent donc sans changement. Un squelette différent est refusé, et l’os fautif est nommé.
- Tant qu’un gros plan manque, le corps du jeu le remplace, avec le visage d’essai.

Aucun gros plan n’existe encore. Commande, prompts et budgets : [bases détaillées d’Awa et de Tor](gdd/bases-gros-plan.md).

## Le contrat du visage

Une tête qui joue porte huit formes et deux os. Les noms sont exacts :

| Forme | Effet |
| ----- | ----- |
| `blink` | Paupières fermées |
| `squint` | Yeux plissés |
| `browsUp` | Sourcils levés |
| `browsDown` | Sourcils froncés |
| `browsSad` | Sourcils tristes, hauts près du nez |
| `smile` | Coins de la bouche levés |
| `frown` | Coins de la bouche baissés |
| `mouthOpen` | Bouche ouverte |

- **Os :** `LeftEye` et `RightEye`, enfants de `Head`, au centre de chaque œil.
- **Limite :** huit formes par maillage, c’est le plafond du moteur. Il ne déplace que les points, il ne corrige pas la lumière sur les plis.
- **Géométrie :** yeux séparés du visage, paupières et bouche découpées pour s’ouvrir, avec dents et langue.

Ce n’est pas de l’IK au sens strict. Le regard est une direction donnée aux deux os. Dans la cut scene, `gaze.ts` la calcule vers un point, la caméra ou une personne, et tourne aussi la tête et le cou.

Un GLB qui porte ces formes et ces os remplace le visage d’essai sans changer le code.

## Le visage d’essai

En attendant, le studio calcule les huit formes et les deux os sur les têtes adultes actuelles. Cela suffit pour régler les expressions, pas pour tourner.

- La bouche est peinte : elle s’étire, elle ne s’ouvre pas.
- Paupières fermées, la peau s’étire et l’ombre peinte se déforme.
- Les enfants, les adolescents et les anciens n’ont pas de visage d’essai.
- Le jeu ne porte pas ces visages. Le studio de cut scenes les fait jouer avec « Têtes d’essai » : [studio.md](studio.md#faire-jouer-les-acteurs--jeu-).

## Où est le code

| Dossier | Rôle |
| ------- | ---- |
| `src/avatar/` | Réglages, distribution, expressions : pur et testé |
| `src/avatar/stage/` | Scène du studio, visage d’essai et regard vers une cible |
| `src/avatarStudio/` | Interface et enregistrement |
| `src/mocup/blockout/avatarBody.ts`, `avatarFace.ts`, `bodyShape.ts` | Teinte, taille, visage et morphologie sur un corps du jeu |
| `avatars/cast.json` | Les personnages importants |

## La suite

| Ticket | Contenu | Priorité |
| ------ | ------- | -------- |
| `AVA-1` | Images reçues, 3D attendue. Le crâne détaillé d’Awa, bouche, dents et langue comprises, pour essai. Puis ses cheveux, son corps, et Tor : [commande](gdd/bases-gros-plan.md) | P0 |
| `AVA-2` | Livré : clés d’expression et de regard dans les [cut scenes](studio.md#faire-jouer-les-acteurs--jeu-). L’intro a un premier jeu, à corriger par l’auteur | P0 |
| `AVA-3` | [Pièces à combiner](gdd/bases-gros-plan.md#des-pièces-à-combiner) : coupes, barbes, formes de visage, cicatrices, dans le studio et en jeu. Attend le premier crâne nu | P1 |
| `AVA-5` | La morphologie des habitants du jeu, tirée de leur graine. À mesurer avant : chaque forme demande un maillage de plus | P1 |
| `AVA-4` | Visages des autres âges, si une scène en a besoin | P2 |
