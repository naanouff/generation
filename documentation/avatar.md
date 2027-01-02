# Studio d’avatar

**Statut :** 1er janv. 2027. Les habitants varient en jeu et le studio marche. Tous les adultes et les deux anciens ont leur gros plan, qui joue, et leur corps de jeu. Awa et Tor tournent dans l’intro. Restent les têtes des adolescents et des enfants.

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
- **Au centre :** la personne dans une [hutte](#la-hutte-et-le-flou), vue de face, de profil ou en pied, avec l’heure. « Gros plan » et « Version du jeu » comparent les deux résolutions.
- **La cible du regard :** « Cible dans la vue » montre un trident. On le tire, les yeux partent, la tête et le cou suivent.
- **En bas, « Parole » :** on écrit en français, Awa ou Tor le dit dans la langue du jeu, avec une voix d’essai si Piper est installé. Détail : [lipsync.md](lipsync.md) et [voix.md](voix.md).
- **Les mains :** une cible par main, dans l’onglet « Mains ». Elle se pose sur le poignet, puis se tire dans la vue. La force va du geste à la cible. On règle aussi le coude et le poignet. Un seul trident à la fois : « Reprendre les flèches » le rend à une autre cible. Ces poses servent à essayer, elles ne sont pas enregistrées.
- **Les jambes :** une cible par pied, dans l’onglet « Jambes ». Elle se pose sur la cheville et la vue passe en pied. On règle la force, le genou, la pointe et le sens du pied. Le pied ne passe pas sous le sol et suit sa pente. Si la jambe est trop courte, le bassin descend et l’autre pied reste posé.
- **À droite :** onze expressions et leur force, le regard, huit formes du visage, la mâchoire et la langue une par une, le clignement.

Un personnage ajouté est enregistré, mais ni le jeu ni les cut scenes ne l’emploient encore. Seuls Awa et Tor servent aux cut scenes.

## Les habitants du jeu

Un avatar tient en cinq réglages : peau, cheveux, roux, yeux, taille. Il se calcule depuis la graine de la colonie et le numéro de la personne. La sauvegarde ne change pas. Un enfant tient de ses deux parents, avec un petit écart.

- La teinte se fait dans le shader, sans texture ni modèle en plus. Les vêtements ne changent pas. Les cheveux gris des anciens restent gris.
- **La taille reste dans celle de l’âge.** L’avatar ajoute au plus 5 %. Le plus grand enfant reste plus petit que le plus petit adolescent, et de même pour l’adolescent et l’adulte. Un test le garantit.
- **Yeux :** de brun noir à bleu, en passant par noisette, vert et gris. À zéro, l’œil garde la couleur du modèle. Le shader peint l’iris : la pupille devient noire, le blanc et le reflet restent. La place de l’iris est relevée à la main sur chaque corps, dans `irises.ts`.
- **Carrure :** dix carrures, chacune avec son visage chez les adultes. Une personne sur deux tient celle de sa mère ou de son père. Une courte liste suffit : chaque carrure portée garde un maillage en mémoire.
- **Tenue :** elle suit la carrure. Huit teintes de peau de bête, plus ou moins claires. La fourrure blanche ne bleuit jamais.
- **Awa et Tor** portent la morphologie de leur fiche, et leurs tenues comme l’auteur les a peintes.
- **Coût, mesuré à 100 habitants le 31 déc. 2026 :** pas d’écart visible, environ 70 images par seconde avec et 67 sans. La mémoire de la carte passe de 988 à 1 032 Mo.
- **Coiffure et barbe des adultes** (`hairdo.ts`, tirage dans `build.ts`), retenues par l’auteur le 1er janv. 2027. La graine tire une coupe, queue ou bataille. Un homme peut aussi être rasé, et porter une barbe ou une barbe de trois jours. Ces adultes ont le corps d’Awa ou de Tor au crâne nu (`corps-f-nu`, `corps-h-nu`), en jeu et au studio. Cheveux et barbe forment un seul maillage par-dessus (`hairdresser.ts`), partagé entre ceux qui ont la même coiffure. Sous un bonnet, ce qui dépasse le bord est retiré. En gros plan, la barbe suit aussi la mâchoire et les lèvres, et la queue de cheval se balance.
- **Au studio**, la coupe et la barbe se [choisissent](#morphologie-et-tenue).
- **Anciens corps adultes :** plus personne ne les montre. `corps-h-adulte` reste chargé pour son attente qui respire. `corps-f-adulte` ne sert plus qu’aux scripts et aux tests.
- **Limite :** deux coupes et une barbe seulement. Les enfants et les adolescents gardent leur tête d’un seul bloc. Les anciens gardent toujours leur coiffure : une tresse pour elle, une longue barbe pour lui. La suite est dans [coiffures et barbes](gdd/todo-coiffures-barbes.md).

## Morphologie et tenue

Repris de l’éditeur d’avatar w3dts de l’auteur : des formes nommées qui vont de −1 à 1, et des vêtements qui suivent le corps. Zéro rend toujours le corps d’origine.

- **Corps, à tous les âges :** corpulence, ventre, épaules, hanches.
- **Visage, adultes seulement :** mâchoire, joues, menton, nez. Les expressions jouent par-dessus.
- **Vêtements :** chaque point du vêtement prend ce que la peau voisine a bougé. La coupe ne change pas.
- **Tenue :** sans vêtement, hiver, été, voyage. Le studio ne propose que les tenues taillées pour le corps. Changer de corps retire une tenue qui ne va plus.
- **Coiffure, adultes seulement :** une liste « Coupe » (queue basse, en bataille, crâne rasé) et, pour un homme, une liste « Barbe » (aucune, trois jours, courte). Le choix s’enregistre dans la fiche, sous `hairdo`. Une fiche sans choix prend la queue pour une femme, la bataille pour un homme. Passer d’une femme à un homme remet cette coiffure. Awa et Tor gardent les cheveux de leur modèle.
- **Limites :** ces formes sont calculées, pas sculptées. Une vraie forme ronde ou carrée attend les [bases détaillées](gdd/bases-gros-plan.md). La lumière sur la peau ne suit pas la déformation.
- **Cut scenes :** Awa et Tor y portent la morphologie et la tenue de leur fiche. Sans tenue, ils prennent celle d’hiver. Le jeu lit leur morphologie, pas leur tenue : il les habille selon ce que la colonie a cousu.

## Deux résolutions

**Figé, 31 déc. 2026.** Chaque personnage important a deux versions : très détaillée pour les cut scenes, simple pour le jeu. Les deux sortent de la même base, pour se ressembler.

- Le gros plan se range dans `public/models/gros-plan/`, sous le nom du corps du jeu. Il s’inscrit dans `DETAILED_BODIES`, dans `src/mocup/blockout/detailedBodies.ts`.
- Seuls les deux studios le chargent. Le jeu ne le télécharge jamais.
- Il garde les os du jeu, dans le même ordre, avec les yeux à la fin. Les gestes et les tenues marchent donc sans changement. Un squelette différent est refusé, et l’os fautif est nommé.
- Tous les adultes et les deux anciens ont leur gros plan. Les enfants et les adolescents n’en ont pas.
- Tant qu’un gros plan manque, le corps du jeu le remplace, avec le visage d’essai.

Commande, prompts et budgets : [bases détaillées d’Awa et de Tor](gdd/bases-gros-plan.md).

### Fabriquer un gros plan

Awa et Tor sont faits, avec 30 451 et 33 113 triangles et une texture de 4096 chacun. Tor a été refait le 1er janv. 2027 ; l’ancien, nommé `homme`, ne sert plus qu’au crâne, à la coupe et à la barbe des autres hommes. Dans le jeu, Tor a 5 600 triangles, autant qu’un homme du camp avec barbe et cheveux épais. L’ancienne et l’ancien prennent les corps d’Awa et de Tor, avec leur propre tête ridée : 31 046 et 33 050 triangles en gros plan, 4 369 et 5 599 dans le jeu. L’auteur peint leurs cheveux en brun ; le script les passe au gris, un peu chaud, car la lumière froide du jour bleuit un gris pur. Un modèle se refait depuis les fichiers de l’auteur, en une à cinq minutes :

```
python scripts/build-closeup.py awa <dossier des modèles>
python scripts/build-closeup.py tor <dossier des modèles>

# Les crânes nus du jeu, puis les coiffures
python scripts/build-closeup.py awa <dossier des modèles> --heads <dossier de travail>
python scripts/build-closeup.py homme <dossier des modèles> --heads <dossier de travail>
python scripts/closeup_heads.py <dossier de travail>
```

**Les crânes nus.** Les cheveux ras se peignent en dernier, sur chaque version (`Barber`, dans `closeup_heads.py`). L’oreille se reconnaît à ce qui dépasse du côté du crâne : la peinture en fait le tour. Dans la version du jeu, les plis de l’oreille sont adoucis avant de retirer des triangles, sinon ils se retournent. Awa passe avant `homme` : le crâne nu de l’homme lui prend les os de sa queue de cheval.

Chaque commande sort les deux versions, le gros plan et celle du jeu. Elles ne peuvent donc plus s’éloigner l’une de l’autre.

- Il faut, pour la tête, le corps, les cheveux et la main droite, le FBX en quads et le GLB du même nom, qui porte la texture. Pour un homme, la barbe en plus. Si le FBX manque, les quads sont refaits depuis le GLB.
- `closeup_game.py` et `closeup_game_blender.py` tirent la version du jeu du gros plan : moins de triangles, pas de dents ni de langue, et les couleurs du gros plan repeintes sur une texture de 1024. La ligne des lèvres, qui était un pli, est peinte.
- `closeup_blender.py` coupe les yeux, la bouche, le cou et les poignets, pose les cheveux et réunit les textures. `closeup_face.py` ajoute yeux, dents et langue, et calcule les huit formes et la part de la mâchoire. `closeup_hair.py` noue la lanière de cuir et place les os de la queue de cheval, ou ajoute les mèches de la nuque. `build-closeup.py` pose le squelette du jeu et porte les réglages de chaque personnage. Un corps riggé par l’auteur (`rigged`) garde ses propres poids.
- La barbe suit la peau qu’elle couvre : chaque expression la déplace avec la mâchoire et les joues. Les lèvres restent libres. Dessous, la peau rentre de quelques millimètres là où elle percerait les poils : c’est le travail de `closeup_beard.py`, pour les deux versions.
- L’outil 3D de l’auteur change parfois les proportions d’une coupe ou d’une barbe. `reach` et `marks`, dans les réglages du personnage, les remettent sur la tête.
- Une coupe ouverte à l’arrière se ferme toute seule : six rangs de mèches, de la même couleur, descendent du sommet à la nuque. Dessous, le crâne est peint de la couleur des cheveux.
- La main gauche est la droite en miroir. Les deux partagent la même texture.
- Seuls les yeux brillent. Chaque point du modèle porte sa brillance, `_SHINE` dans le GLB, et le moteur la reçoit dans le rouge de la couleur du point. Peau, cheveux, dents et tenues restent mats.
- Le point de lumière dans l’œil n’est pas peint. `avatar_glint` le calcule sur la forme de l’œil, depuis le soleil ou la lune ramenés du côté de la caméra : il existe donc même à contre-jour, et suit le regard, la caméra et l’heure.
- Les cheveux gardent leur moitié gauche, copiée en miroir. Leurs côtés reculent de `earShift` pour que l’oreille passe dans l’arche prévue.
- La queue de cheval a ses os, `Tail1` à `Tail4`, sous la tête et après les yeux. `hairTail.ts` les anime : retard sur la tête, pesanteur, brise légère, et jamais dans le cou ni le dos. Avec le manteau d’hiver, elle passe par-dessus la capuche. Tout corps qui porte ces os est animé, sans réglage.
- Une queue de cheval reste visible sur toutes les tenues.
- Blender 5.2 est attendu à sa place habituelle. Sinon, donner son chemin dans la variable `BLENDER`.

## Le contrat du visage

Une tête qui joue porte huit formes et quatre os. Les noms sont exacts :

| Forme | Effet |
| ----- | ----- |
| `blink` | Paupières fermées |
| `squint` | Yeux plissés |
| `browsUp` | Sourcils levés |
| `browsDown` | Sourcils froncés |
| `browsSad` | Sourcils tristes, hauts près du nez |
| `smile` | Coins de la bouche levés |
| `frown` | Coins de la bouche baissés |
| `mouthRound` | Bouche ronde |

- **Os :** `LeftEye` et `RightEye`, enfants de `Head`, au centre de chaque œil.
- **La bouche s’ouvre par un os :** `Jaw`, sous `Head`, porte la lèvre du bas, les dents du bas, la langue et la barbe. `Tongue`, sous `Jaw`, lève la pointe de la langue.
- **Limite :** huit formes par maillage, c’est le plafond du moteur. Il ne déplace que les points, il ne corrige pas la lumière sur les plis.
- **Géométrie :** yeux séparés du visage, paupières et bouche découpées pour s’ouvrir, avec dents et langue.

Ce n’est pas de l’IK au sens strict. Le regard est une direction donnée aux deux os. Dans la cut scene, `gaze.ts` la calcule vers un point, la caméra ou une personne, et tourne aussi la tête et le cou.

Un GLB qui porte ces formes et ces os remplace le visage d’essai sans changer le code.

## Le visage d’essai

Quand un gros plan manque, le studio calcule les huit formes et les deux os sur la tête du jeu. Cela suffit pour régler les expressions, pas pour tourner.

- La bouche est peinte : elle s’étire, elle ne s’ouvre pas.
- Paupières fermées, la peau s’étire et l’ombre peinte se déforme.
- Les enfants et les adolescents n’ont pas de visage d’essai.
- Ni le jeu ni les cut scenes ne portent ces visages. Awa et Tor y jouent avec leur gros plan : [studio.md](studio.md#faire-jouer-les-acteurs---jeu-).

## L’interface du studio

Livré, `AVA-6` : le studio emploie les mêmes paquets que le studio de cut scenes.

- **`w3dts-editor-ui` :** des panneaux à déplacer, à empiler ou à agrandir, les listes et les nombres. Le style est commun aux deux studios.
- **`w3dts-editor` :** le trident de la cible du regard. Il sert aussi aux mains et aux pieds.

## La hutte et le flou

- **Hutte.** C’est l’intérieur de hutte des cut scenes, avec son feu. Le changer là-bas le change ici. Le studio lui ajoute un pan devant, et cache celui qui passerait entre la caméra et la personne.
- **Place.** C’est la hutte des cut scenes, au centre du monde. La vallée du jeu est cachée.
- **Lumière.** Une lampe douce éclaire le visage, en plus du feu et de l’heure.
- **Flou.** La personne reste nette. Le fond est très flou de près, et deux fois moins en pied. Le réglage suit aussi le zoom : `src/avatar/portrait.ts`.

## L’IK, prochaine étape

Existent déjà : `solveTwoBoneIk` dans `w3dts-animation`, la main gauche sur le manche des outils en jeu (`inhabitantIk.ts`), le regard vers une cible (`gaze.ts`), les mains et les pieds vers la leur (`hands.ts`, `feet.ts`). Le calcul commun aux bras et aux jambes est dans `limb.ts`.

Proposition `AVA-7`, dans cet ordre :

1. **Regard.** Livré avec `AVA-6` : une cible à tirer dans la vue, avec le code des cut scenes.
2. **Mains.** Livré dans le studio d’avatar, pour le gros plan et la version du jeu. Une cible par main, avec un poids de 0 à 1, l’orientation du poignet et le côté où part le coude.
3. **Jambes.** Livré dans le studio d’avatar, pour le gros plan et la version du jeu. Une cible par pied et le côté où part le genou. Les pieds se posent sur la pente et le bassin descend s’il le faut. Il descend tout droit : il n’avance pas vers le pied.
4. **Cut scenes.** Les mêmes cibles deviennent des clés : tenir le panier à deux mains, prendre une main, s’appuyer.

L’IK passe après le geste joué : à poids nul, le geste ne change pas. Les doigts gardent des poses toutes faites, sans IK.

## Où est le code

| Dossier | Rôle |
| ------- | ---- |
| `src/avatar/` | Réglages, distribution, expressions : pur et testé |
| `src/avatar/stage/` | Scène du studio, visage d’essai, regard, mains et pieds vers une cible |
| `src/avatar/build.ts` | Carrures et teintes des tenues, tirées de la graine |
| `src/avatarStudio/` | Interface et enregistrement |
| `src/mocup/blockout/avatarBody.ts`, `avatarFace.ts`, `bodyShape.ts` | Teinte, taille, visage et morphologie sur un corps du jeu |
| `src/mocup/blockout/tailor.ts`, `irises.ts` | Les tenues taillées pour une carrure, la place des iris |
| `avatars/cast.json` | Les personnages importants |

## La suite

| Ticket | Contenu | Priorité |
| ------ | ------- | -------- |
| `AVA-1` | Awa est retenue. Tor est refait, à juger par l’auteur. Prompts prêts pour leur version âgée : [références des personnages](gdd/references-personnages.md). Travail déjà fait : [liste à cocher](gdd/todo-awa-tor-gros-plan.md), [commande](gdd/bases-gros-plan.md) | P0 |
| `AVA-2` | Livré : clés d’expression et de regard dans les [cut scenes](studio.md#faire-jouer-les-acteurs---jeu-). Le jeu de l’intro a été repris plan par plan le 1er janv. 2027 | P0 |
| `AVA-6` | Livré : le studio dans `w3dts-editor-ui`, la cible du regard, la hutte et le flou : [détail](#linterface-du-studio) | P0 |
| `AVA-7` | Les clés des cut scenes ; le regard, les mains et les jambes sont faits : [détail](#lik-prochaine-étape) | P0 |
| `AVA-3` | [Pièces à combiner](gdd/bases-gros-plan.md#des-pièces-à-combiner) : coupes, barbes, formes de visage, cicatrices, dans le studio et en jeu. Les coupes et la barbe reçues sont en jeu et retenues. Commande prête : [coiffures et barbes](gdd/todo-coiffures-barbes.md) | P1 |
| `AVA-5` | Livré : carrures, visages, couleur des yeux et des tenues chez les [habitants du jeu](#les-habitants-du-jeu) | P1 |
| `AVA-4` | Anciens faits le 1er janv. 2027. Restent les têtes des adolescents et des enfants, avec des cheveux à part. Prompts prêts : [références des personnages](gdd/references-personnages.md) | P1 |
