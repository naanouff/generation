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

- **À gauche :** les personnages importants, leur corps, leur peau, leurs cheveux, leur taille. Awa et Tor ne se retirent pas.
- **Au centre :** la personne dans la vallée, vue de face, de profil ou en pied, avec sa tenue et l’heure.
- **À droite :** dix expressions et leur force, le regard, huit formes du visage une par une, le clignement.

Un personnage ajouté est enregistré, mais ni le jeu ni les cut scenes ne l’emploient encore. Seuls Awa et Tor servent aux cut scenes.

## Les habitants du jeu

Un avatar tient en quatre réglages : peau, cheveux, roux, taille. Il se calcule depuis la graine de la colonie et le numéro de la personne. La sauvegarde ne change pas. Un enfant tient de ses deux parents, avec un petit écart.

- La teinte se fait dans le shader, sans texture ni modèle en plus. Les vêtements ne changent pas. Les cheveux gris des anciens restent gris.
- **La taille reste dans celle de l’âge.** L’avatar ajoute au plus 5 %. Le plus grand enfant reste plus petit que le plus petit adolescent, et de même pour l’adolescent et l’adulte. Un test le garantit.
- Tous partagent encore la même tête par corps. Des têtes et des coiffures différentes viendront avec le lot `N-14`.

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
- **Géométrie :** yeux séparés du visage, paupières et bouche découpées pour s’ouvrir.

Ce n’est pas de l’IK au sens strict. Le regard est une direction donnée aux deux os. Viser un point ou une personne sera à calculer dans la cut scene.

Un GLB qui porte ces formes et ces os remplace le visage d’essai sans changer le code.

## Le visage d’essai

En attendant, le studio calcule les huit formes et les deux os sur les têtes adultes actuelles. Cela suffit pour régler les expressions, pas pour tourner.

- La bouche est peinte : elle s’étire, elle ne s’ouvre pas.
- Paupières fermées, la peau s’étire et l’ombre peinte se déforme.
- Les enfants, les adolescents et les anciens n’ont pas de visage d’essai.
- Ces visages n’existent que dans le studio d’avatar, ni dans le jeu ni dans les cut scenes.

## Où est le code

| Dossier | Rôle |
| ------- | ---- |
| `src/avatar/` | Réglages, distribution, expressions : pur et testé |
| `src/avatar/stage/` | Scène du studio et visage d’essai |
| `src/avatarStudio/` | Interface et enregistrement |
| `src/mocup/blockout/avatarBody.ts`, `avatarFace.ts` | Teinte, taille et visage sur un corps du jeu |
| `avatars/cast.json` | Les personnages importants |

## La suite

| Ticket | Contenu | Priorité |
| ------ | ------- | -------- |
| `AVA-1` | Une tête détaillée pour Awa, selon le contrat, pour essai. Puis Tor | P0 |
| `AVA-2` | Clés d’expression et de regard dans les cut scenes, avec le regard vers un point ou une personne | P0 |
| `AVA-3` | Têtes et coiffures différentes en jeu, avec le lot `N-14` | P1 |
| `AVA-4` | Visages des autres âges, si une scène en a besoin | P2 |
