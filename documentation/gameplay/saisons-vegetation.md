# Saisons et végétation

Livré le 28 décembre 2026, à relire en jeu. Quatre demandes de l’auteur : travailler le passage d’une saison à l’autre, adapter la végétation aux quatre saisons, enneiger ce qui n’est pas végétal, faire pousser et mourir les plantes.

## Une saison glisse vers la suivante

[`seasonLook.ts`](../../src/gameView/seasonLook.ts) traduit le jour et l’heure en six parts de 0 à 1 : automne, feuilles, fleurs, neige, glace, vert du printemps. Toute l’image lit ces parts. Plus rien ne bascule d’un coup.

| Moment | Ce qui se voit |
|---|---|
| Fin d’été | les premières plantes roussissent un jour et demi avant l’automne |
| Automne | l’herbe jaunit par plaques, les fleurs se fanent, les feuilles tombent dans les quatre derniers jours |
| Début d’hiver | la rivière prend en une demi-journée, la neige se pose par plaques en deux jours et demi |
| Printemps | dégel et vallée reverdie en deux jours et demi. Depuis l’étape 4, la partie continue |

- Chaque plante a son heure : deux arbres voisins ne changent pas en même temps.
- La neige au sol et la glace ne dépendent plus du temps du jour. Une éclaircie d’hiver garde la vallée blanche.
- Le temps change en 7 secondes à vitesse x1 : ciel, lumière et brume glissent, la pluie faiblit pendant que la neige arrive. La pause arrête aussi ce passage.
- Le temps du jour : pluie en automne et neige en hiver, avec une éclaircie tous les quatre jours. Brouillard la veille de l’automne et la veille de l’hiver. Un coup de froid passe avant tout le reste.
- La température glisse elle aussi, sur les deux jours autour du changement.

## La végétation aux quatre saisons

- **Feuillus** : vert, puis jaune, orange ou rouge selon l’arbre, puis nus, puis enneigés, puis vert tendre.
- **Sapins** : toujours verts, la neige se pose sur chaque étage.
- **Buissons** : ils roussissent, gardent leurs feuilles et portent la neige.
- **Fleurs et nénuphars** : ils se fanent un par un et reviennent au printemps.
- **Iris et joncs** : couleur de paille en hiver.

L’arbre qui perd ses feuilles est dessiné deux fois au même endroit : le feuillage troué et l’arbre nu. Le modèle d’hiver ne montre sa neige que lorsqu’elle est tombée. [`fix-winter-tree.py`](../../scripts/fix-winter-tree.py) a recentré ce modèle, qui se dressait à 1,7 m de sa vraie place, et rattaché à la neige les brindilles qui auraient flotté.

## La neige sur le reste

Rochers, cailloux, tas de bûches, huttes, entrepôt, puits, séchoir, paniers, source et grotte prennent la neige sur ce qui regarde le ciel. Aucun modèle n’a été dupliqué : la neige est posée sur la couleur, dans le matériau. Un bâtiment construit en plein hiver naît enneigé. Le foyer, les habitants, les animaux et les outils n’en portent pas.

## Naître, grandir, mourir

Les règles sont dans [`vegetation.ts`](../../src/game/systems/vegetation.ts), les chiffres dans [`balance.ts`](../../src/game/balance.ts).

- Un arbre pousse en 24 jours de belle saison, plus lentement en automne, pas du tout en hiver. Il se coupe à partir de la moitié de sa taille et donne du bois selon cette taille.
- Environ un arbre sur huit meurt chaque année, entre le jour 4 et le jour 22 la première. Il reste debout 6 jours, sec, avec 70 % de son bois, puis tombe. C’est du bois à prendre avant qu’il ne disparaisse.
- Là où un arbre a été coupé ou est tombé, une pousse a chaque jour une chance sur quatre d’apparaître, hors hiver, si rien n’est construit à côté.
- Les carottes sauvages grandissent. Celles qui restent en terre gèlent au premier jour d’hiver, comme les champignons.
- Une pousse ne barre pas le chemin.
- La fiche d’une plante dit son âge : jeune pousse, en croissance, mort. Le journal note chaque pousse, mort, chute et gel.

Sur 40 parties simulées, le résultat ne bouge pas : 40 hivers passés, 5,25 rations et 2,9 bois restants en moyenne, avant comme après.

## Limites connues

- L’ombre d’un arbre nu reste celle de sa couronne pleine.
- Rien ne tombe à l’écran quand un arbre meurt : il disparaît à la fin de ses 6 jours.
